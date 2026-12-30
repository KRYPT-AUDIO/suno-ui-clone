"""ACE-Step 1.5 for the Onus app: a private generate/result API on Modal.

Based on https://modal.com/docs/examples/generate_music
Deploy: modal deploy modal/onus_music.py
Needs a secret named onus-music-token holding ONUS_TOKEN.
"""

from pathlib import Path

import modal

app = modal.App("onus-music")

checkpoints_dir = "/opt/ace-step/checkpoints"
model_cache = modal.Volume.from_name("ACE-Step-v15-model-cache", create_if_missing=True)

image = (
    modal.Image.from_registry(
        "nvidia/cuda:13.0.0-cudnn-devel-ubuntu22.04", add_python="3.12"
    )
    .apt_install("git", "ffmpeg")
    .run_commands(
        "git clone --branch v0.1.6 --depth 1 https://github.com/ace-step/ACE-Step-1.5.git /opt/ace-step",
    )
    .uv_pip_install(
        "/opt/ace-step", "hf_transfer==0.1.9", "torchcodec==0.10.0", "torch~=2.10.0"
    )
    .entrypoint([])
    .env({"ACESTEP_PROJECT_ROOT": "/opt/ace-step", "HF_HUB_ENABLE_HF_TRANSFER": "1"})
)

web_image = modal.Image.debian_slim(python_version="3.12").uv_pip_install(
    "fastapi[standard]==0.115.4"
)


# One GPU at most, and it stops a minute after the last song, to protect credit.
@app.cls(
    gpu="l40s",
    image=image,
    volumes={checkpoints_dir: model_cache},
    max_containers=1,
    scaledown_window=60,
    timeout=600,
    restrict_modal_access=True,
)
class MusicGenerator:
    @modal.enter()
    def init(self):
        from acestep.handler import AceStepHandler
        from acestep.llm_inference import LLMHandler
        from acestep.model_downloader import ensure_lm_model, ensure_main_model

        lm_model_name = "acestep-5Hz-lm-4B"
        ensure_main_model(checkpoints_dir=checkpoints_dir)
        ensure_lm_model(model_name=lm_model_name, checkpoints_dir=checkpoints_dir)

        self.dit_handler = AceStepHandler()
        status, ok = self.dit_handler.initialize_service(
            project_root="/opt/ace-step",
            config_path="acestep-v15-turbo",
            device="cuda",
        )
        if not ok:
            raise RuntimeError(f"DiT model initialization failed: {status}")

        self.llm_handler = LLMHandler()
        status, ok = self.llm_handler.initialize(
            checkpoint_dir=checkpoints_dir,
            lm_model_path=lm_model_name,
            backend="vllm",
            device="cuda",
        )
        if not ok:
            raise RuntimeError(f"LM initialization failed: {status}")

    @modal.method()
    def run(self, prompt: str, lyrics: str, duration: float) -> bytes:
        from acestep.inference import GenerationConfig, GenerationParams, generate_music

        result = generate_music(
            self.dit_handler,
            self.llm_handler,
            GenerationParams(
                caption=prompt, lyrics=lyrics, duration=duration, thinking=True
            ),
            GenerationConfig(audio_format="mp3", batch_size=1, use_random_seed=True),
            save_dir="/dev/shm",
        )
        if not result.success:
            raise RuntimeError(f"Music generation failed: {result.error}")
        return Path(result.audios[0]["path"]).read_bytes()


@app.function(
    image=web_image,
    secrets=[modal.Secret.from_name("onus-music-token")],
    max_containers=1,
)
@modal.concurrent(max_inputs=20)
@modal.asgi_app()
def api():
    import hmac
    import os

    from fastapi import Depends, FastAPI, HTTPException, Response
    from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
    from pydantic import BaseModel, Field

    web = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    bearer = HTTPBearer()

    def check_token(auth: HTTPAuthorizationCredentials = Depends(bearer)):
        if not hmac.compare_digest(
            auth.credentials.encode(), os.environ["ONUS_TOKEN"].encode()
        ):
            raise HTTPException(401, "Wrong token")

    class Song(BaseModel):
        prompt: str = Field(max_length=2000)
        lyrics: str = Field(max_length=5000)
        duration: float = Field(120, ge=10, le=240)

    @web.post("/generate", dependencies=[Depends(check_token)])
    def generate(song: Song):
        call = MusicGenerator().run.spawn(song.prompt, song.lyrics, song.duration)
        return {"id": call.object_id}

    @web.get("/result/{call_id}", dependencies=[Depends(check_token)])
    def result(call_id: str):
        try:
            audio = modal.FunctionCall.from_id(call_id).get(timeout=0)
        except TimeoutError:
            return Response(status_code=202)
        except Exception as error:
            print(f"{call_id} failed: {error!r}")
            raise HTTPException(422, "ACE-Step could not make this song")
        return Response(audio, media_type="audio/mpeg")

    return web
