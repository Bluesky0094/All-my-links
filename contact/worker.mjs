const forms = new Map([
  ['/demo', {subject:'Richiesta demo', hosts:['madebysc.com','madebysc.pages.dev']}]
]);

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const form = forms.get(path);
    const origin = request.headers.get('Origin');
    if (!form?.hosts.some(host => origin === 'https://' + host)) return new Response(null,{status:403});
    const reply = status => new Response(null,{status,headers:{
      'Access-Control-Allow-Origin':origin, 'Vary':'Origin',
      'Access-Control-Allow-Methods':'POST', 'Access-Control-Allow-Headers':'Content-Type',
      'Cache-Control':'no-store'
    }});
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Content-Type') !== 'application/json') return reply(415);
    const length = Number(request.headers.get('Content-Length'));
    if (!(length > 0 && length <= 8192)) return reply(413);
    const {nome,email,messaggio,token} = await request.json().catch(() => null) || {};
    if (typeof nome !== 'string' || !nome.trim() || nome.length > 80 || /[\r\n]/.test(nome) ||
        typeof email !== 'string' || email.length > 150 || !/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) ||
        typeof messaggio !== 'string' || messaggio.length > 500 ||
        typeof token !== 'string' || !token || token.length > 2048) return reply(400);
    try {
      if (!env.TURNSTILE_SECRET) return reply(503);
      const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method:'POST', body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token})
      });
      const result = await check.json();
      if (!result.success || result.action !== path.slice(1) || origin !== 'https://' + result.hostname) return reply(403);
      await env.EMAIL.send({
        from:'noreply@madebysc.com',to:'stefanocaccamo1@outlook.com',replyTo:email,
        subject:form.subject,text:[nome,email,origin,'',messaggio].join('\n')
      });
      return reply(204);
    } catch { return reply(502); }
  }
};
