import sessionHandler from '../../api/session.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(sessionHandler);
