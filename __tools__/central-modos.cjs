// Prueba funcional y visual de la central: modos, pulsos, ciudad y rótulos.
// Uso: node __tools__/central-modos.cjs <carpeta_de_capturas>
const {chromium}=require('playwright')
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pagePath=path.join(__dirname,'../modelo3D_represa/Represa Hidroelectrica 3D (standalone).html')
const out=process.argv[2]||'.'
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:760}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(0,240))})
  try{
    page.setDefaultTimeout(15000)
    await page.goto(pathToFileURL(pagePath).href)
    await page.waitForSelector('three-d-stage canvas')
    await page.waitForTimeout(1500)
    const shot=async name=>page.locator('three-d-stage canvas').first().screenshot({path:path.join(out,name+'.png')})
    const cam=(c)=>page.evaluate(c=>{const s=document.querySelector('three-d-stage');s._camera.position.set(c[0],c[1],c[2]);s._controls.target.set(c[3],c[4],c[5]);s._controls.update()},c)
    const menu=()=>page.click('#natura-controls-toggle')
    const range=(name,value)=>page.getByRole('slider',{name}).fill(String(value))
    const estado=()=>page.evaluate(()=>{
      const sc=document.querySelector('three-d-stage')._scene
      const P=sc.getObjectByName('pulsos_de_energia'),m=new (P.instanceMatrix.array.constructor)(16)
      let vivos=0
      for(let i=0;i<P.count;i++){const a=P.instanceMatrix.array;if(Math.abs(a[i*16])>1e-4)vivos++}
      const faroles=[];sc.traverse(o=>{if(/^farol_\d/.test(o.name))faroles.push(o.material.emissiveIntensity)})
      return {vivos,total:P.count,farolMax:Math.max(...faroles),texto:document.querySelector('.lab header strong').textContent,
        ciudad:(document.querySelector('.lab-city')||{}).textContent}
    })
    const modo=async m=>{await page.getByRole('button',{name:m,exact:true}).click();await page.waitForTimeout(1600)}

    // 1. Modo realista y vistas generales.
    await shot('01-realista-central')
    await cam([150,120,150,30,0,0]);await page.waitForTimeout(500);await shot('02-realista-general')
    await cam([70,48,30,28,18,62]);await page.waitForTimeout(500);await shot('03-subestacion')
    await cam([60,40,-20,90,6,-56]);await page.waitForTimeout(500);await shot('04-reductora')
    let e=await estado(); console.log('inicio',e)
    assert(e.vivos>20,'Hay pulsos con la central generando')
    // 2. Rayos X y corte.
    await modo('Rayos X');await shot('05-rayos-x')
    await cam([36,18,-4,5,6,22]);await page.waitForTimeout(500);await shot('06-rayos-x-cerca')
    await modo('Corte');await shot('07-corte')
    await cam([12,12,-14,3,5,17]);await page.waitForTimeout(500);await shot('08-corte-perspectiva')
    await modo('Realista');await shot('09-vuelta-realista')
    // 3. Noche con la ciudad abastecida.
    await menu();await page.getByRole('button',{name:'Escena',exact:true}).click()
    await page.getByRole('button',{name:'Noche',exact:true}).click().catch(()=>{})
    await menu()
    await cam([175,40,-10,130,6,-62]);await page.waitForTimeout(3000);await shot('10-ciudad-noche')
    e=await estado(); console.log('noche',e)
    assert(e.farolMax>1,'La ciudad está iluminada de noche')
    // 4. Sólo vertedero: sin electricidad, sin pulsos y la ciudad se apaga.
    await menu();await page.getByRole('button',{name:'Caudales',exact:true}).click()
    await page.getByRole('checkbox',{name:/Manual/}).check()
    for(const i of [1,2,3])await range('Apertura del distribuidor '+i,0)
    await range('Apertura del vertedero',100)
    await menu()
    await page.waitForTimeout(1200);await shot('11-cortando')
    await page.waitForTimeout(9000)
    e=await estado(); console.log('solo vertedero',e)
    assert.match(e.texto,/^0,00 MW/)
    assert.equal(e.vivos,0,'Sin generación no hay pulsos')
    assert(e.farolMax<.2,'La ciudad quedó a oscuras')
    await shot('12-ciudad-apagada')
    // 5. Rótulos: se pueden apagar.
    const contar=()=>page.evaluate(()=>{let n=0;document.querySelector('three-d-stage')._scene.traverse(o=>{if(o.isSprite&&o.visible)n++});return n})
    await modo('Corte')
    const visibles=await contar()
    assert(visibles>0,'Hay rótulos antes de apagarlos')
    await page.getByRole('button',{name:'Etiquetas',exact:true}).click()
    await page.waitForTimeout(300)
    const apagados=await page.evaluate(()=>{let n=0;document.querySelector('three-d-stage')._scene.traverse(o=>{if(o.isSprite&&o.visible)n++});return n})
    console.log('rótulos visibles',visibles,'tras apagar',apagados)
    assert.equal(apagados,0)
    await page.getByRole('button',{name:'Etiquetas',exact:true}).click();await page.waitForTimeout(300)
    assert(await contar()>0,'Los rótulos vuelven a encenderse')
    console.log(errors.length?errors:'sin errores')
    assert.deepEqual(errors,[])
    console.log('OK central')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
