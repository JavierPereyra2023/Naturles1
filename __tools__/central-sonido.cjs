// Grabaciones de agua y turbina: carga, bucle sin cortes y mezcla según el estado de la central.
// Uso: node __tools__/central-sonido.cjs <carpeta_de_capturas>
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pagePath=path.join(__dirname,'../modelo3D_represa/Represa Hidroelectrica 3D (standalone).html')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width:1280,height:760}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
    // Registra cada elemento de audio que crea la página.
    await page.addInitScript(()=>{
      const A=window.Audio;window.__aud=[]
      window.Audio=function(src){const e=new A(src);window.__aud.push(e);return e}
      window.Audio.prototype=A.prototype
    })
    page.setDefaultTimeout(15000)
    await page.goto(pathToFileURL(pagePath).href);await page.waitForSelector('three-d-stage canvas');await page.waitForTimeout(1200)
    const menu=()=>page.click('#natura-controls-toggle')
    const panel=()=>page.locator('.lab .tabs').isVisible()
    const abrir=async()=>{if(!await panel())await menu();await page.getByRole('button',{name:'Caudales',exact:true}).click()}
    const range=(name,v)=>page.getByRole('slider',{name}).fill(String(v))
    const leer=()=>page.evaluate(()=>{
      const aud=window.__aud||[]
      const por=n=>aud.filter(e=>e.src.includes(n))
      const g=n=>{const els=por(n);return {n:els.length,src:els[0]&&decodeURIComponent(els[0].src).split('/').slice(-2).join('/'),
        estado:els.map(e=>e.readyState),sonando:els.filter(e=>!e.paused).length,vol:+Math.max(...els.map(e=>e.volume)).toFixed(3),
        dur:+(els[0]&&els[0].duration||0).toFixed(1),err:els.some(e=>e.error)}}
      return {turbina:g('turbina-francis'),agua:g('agua-cascada')}
    })
    // Botón visible en la barra del modelo.
    const boton=page.getByRole('button',{name:'Sonido de agua y turbinas'})
    assert(await boton.isVisible(),'El botón de sonido está a la vista');await page.screenshot({path:require('node:path').join(process.argv[2]||'.','40-boton-sonido.png')})
    await boton.click();await page.waitForTimeout(4000)
    assert.equal(await boton.getAttribute('aria-pressed'),'true')
    let s=await leer();console.log('servicio normal',s)
    assert(s.turbina.n===2&&s.agua.n===2,'Dos copias de cada grabación para el relevo')
    assert(!s.turbina.err&&!s.agua.err&&s.turbina.estado.every(r=>r>=1),'Las grabaciones cargan desde file://')
    assert(s.turbina.sonando>=1&&s.turbina.vol>.1,'Turbina suena con unidades en servicio')
    assert(s.agua.sonando>=1,'Agua suena')
    // Bucle: forzar el final de la copia activa y comprobar que la otra toma el relevo sin silencio.
    const relevo=await page.evaluate(async()=>{
      const els=window.__aud.filter(e=>e.src.includes('agua-cascada')),a=els.find(e=>!e.paused)
      a.currentTime=a.duration-1.2;const min=[]
      for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,50));min.push(els.reduce((s,e)=>s+(e.paused?0:e.volume),0))}
      return {minimo:+Math.min(...min).toFixed(3),cambio:els.indexOf(els.find(e=>!e.paused))!==els.indexOf(a)}
    })
    console.log('relevo del bucle',relevo)
    assert(relevo.cambio&&relevo.minimo>.05,'El relevo no deja silencio')
    // Al refrescar, el sonido vuelve con el primer toque sobre el modelo.
    await page.reload();await page.waitForSelector('three-d-stage canvas');await page.waitForTimeout(1500)
    let r=await leer();assert(r.turbina.n===0,'Sin gesto no se reproduce nada')
    await page.mouse.click(640,380);await page.waitForTimeout(3000)
    r=await leer();console.log('tras refrescar y tocar',r.turbina.sonando,r.agua.sonando,r.turbina.vol,r.agua.vol)
    assert(r.turbina.sonando>=1&&r.agua.sonando>=1,'El sonido recordado vuelve con el primer toque')
    // Sólo vertedero: sin turbinas, agua fuerte.
    await abrir();await page.getByRole('checkbox',{name:/Manual/}).check()
    for(const i of [1,2,3])await range('Apertura del distribuidor '+i,0)
    await range('Apertura del vertedero',100);await menu();await page.waitForTimeout(6000)
    const v=await leer();console.log('sólo vertedero',v)
    assert(v.turbina.sonando===0&&v.turbina.vol<.01,'Sin turbinas no suena la turbina')
    assert(v.agua.vol>s.agua.vol,'El vertedero abierto suena más fuerte')
    // Silenciar detiene todo.
    await page.getByRole('button',{name:'Sonido de agua y turbinas'}).click();await page.waitForTimeout(800)
    assert.equal(await page.getByRole('button',{name:'Sonido de agua y turbinas'}).getAttribute('aria-pressed'),'false')
    const m=await leer();console.log('silenciado',m.turbina.sonando,m.agua.sonando)
    assert(m.turbina.sonando===0&&m.agua.sonando===0,'Silenciar pausa las grabaciones')
    console.log(errors.length?errors:'sin errores');assert.deepEqual(errors,[])
    console.log('OK sonido')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
