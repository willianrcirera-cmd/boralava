// Página de entrada do link de teste. Não tem nada do app: pede a chave ao servidor e só então abre o arquivo cifrado.
(() => {
  const PORTA = 'https://jgbvwplqmeukbexfnyhm.supabase.co/functions/v1/convite', CADA = +'15000', HEX = /^[0-9a-f]{64}$/, $ = s => document.querySelector(s);
  const le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const h = location.hash.slice(1);
  if (HEX.test(h)) { poe('convite:token', h); history.replaceState(null, '', location.pathname); }
  const token = HEX.test(h) ? h : le('convite:token');
  const chaveSessao = () => { try { return Object.keys(localStorage).filter(k => /^sb-.*-auth-token$/.test(k)); } catch (e) { return []; } };
  const sessao = () => { for (const k of chaveSessao()) { try { const t = JSON.parse(le(k)).access_token; if (t) return t; } catch (e) { } } return null; };
  const fim = () => { chaveSessao().forEach(k => localStorage.removeItem(k)); location.replace('./fim.html'); };
  const diz = (t, botao, acao, nota) => { const a = $('#aviso'); a.hidden = false; $('#msg').textContent = t; a.querySelectorAll('button,small').forEach(x => x.remove());
    if (botao) { const b = document.createElement('button'); b.textContent = botao; b.onclick = acao; a.append(b); } if (nota) { const s = document.createElement('small'); s.textContent = nota; a.append(s); } };
  const pede = acao => fetch(PORTA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ acao, token, aparelho: le('convite:aparelho'), sessao: sessao() }) });
  let parou = false;
  async function pulso() { if (parou) return; try { if ((await pede('pulso')).status === 403) { parou = true; fim(); } } catch (e) { } } // sem internet: tenta no próximo
  async function abrir() {
    diz('Abrindo…');
    let r; try { r = await pede('abrir'); } catch (e) { return diz('Sem conexão. Confira a internet e tente de novo.', 'Tentar de novo', abrir); }
    if (r.status === 403) return fim();
    if (!r.ok) return diz('O servidor não respondeu. Tente de novo em um minuto.', 'Tentar de novo', abrir);
    try {
      const d = await r.json(); if (d.aparelho) poe('convite:aparelho', d.aparelho);
      const b = await (await fetch('./app.bin', { cache: 'no-cache' })).arrayBuffer(), bytes = Uint8Array.from(d.chave.match(/../g), x => parseInt(x, 16));
      const k = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
      const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
      const { js, css } = JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
      window.__semPainel = d.painel !== true;
      const s = document.createElement('style'); s.textContent = css; document.head.append(s);
      $('#aviso').remove(); $('#stage').hidden = false;
      await import(URL.createObjectURL(new Blob([js], { type: 'text/javascript' })));
      setInterval(pulso, CADA); document.addEventListener('visibilitychange', () => { if (!document.hidden) pulso(); });
    } catch (e) { console.error(e); location.hash = ''; if ($('#aviso')) diz('Não foi possível abrir neste navegador. Atualize o navegador ou abra pelo Chrome.', 'Tentar de novo', () => location.reload()); }
  }
  if (!token) return location.replace('./fim.html');
  if (le('convite:ciente') === token) abrir();
  else diz('Você recebeu um convite para testar o BoraLavá.', 'Abrir o app', () => { poe('convite:ciente', token); abrir(); }, 'Versão de teste. Este link é só seu: cada acesso fica registrado com data, IP e aparelho.');
})();
