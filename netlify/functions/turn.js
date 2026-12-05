import turnHandler from '../../api/turn.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(turnHandler);
