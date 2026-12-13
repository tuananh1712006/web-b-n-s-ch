import {getStore} from '@netlify/blobs'
import {handle} from '../../api.mjs'
export default req=>handle(req,getStore({name:'aqua-v1',consistency:'strong'}))
