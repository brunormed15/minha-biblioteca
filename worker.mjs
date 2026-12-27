import {api} from './api.mjs'
export default {
  async fetch(request, env) {
    try { return await api(request, env) }
    catch { return Response.json('Falha no banco', {status:503}) }
  }
}
