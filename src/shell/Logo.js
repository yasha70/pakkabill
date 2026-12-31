import { logoSvg } from '../lib/logo';

export const Logo = ({ size = 34 }) => (
  <span className="mark" style={{ width: size, height: size }} aria-hidden dangerouslySetInnerHTML={{ __html: logoSvg(false) }} />
);
