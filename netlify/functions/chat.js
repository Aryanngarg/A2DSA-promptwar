import chatHandler from '../../api/chat.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(chatHandler);
