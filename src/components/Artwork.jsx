import clsx from 'clsx';
import { artFor } from 'utils/media';

const Artwork = ({ id, className, children }) => (
  <div
    className={clsx('relative shrink-0 overflow-hidden', className)}
    style={artFor(id)}
  >
    {children}
  </div>
);

export default Artwork;
