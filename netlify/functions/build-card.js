import buildCardHandler from '../../api/build-card.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(buildCardHandler);
