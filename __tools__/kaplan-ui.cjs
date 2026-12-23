const {chromium}=require('playwright')
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pagePath=path.join(__dirname,'../modelo3D_represa/Represa Hidroelectrica 3D (standalone).html')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:1200,height:780}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,200))})
    page.setDefaultTimeout(10000)
    await page.goto(pathToFileURL(pagePath).href)
    await page.waitForSelector('three-d-stage canvas')
    const menu=()=>page.click('#natura-controls-toggle')
    const tab=name=>page.getByRole('button',{name,exact:true}).click()
    const range=(name,value)=>page.getByRole('slider',{name}).fill(String(value))
    const text=()=>page.locator('.lab').innerText()
    const view=name=>page.getByLabel('Vistas y componentes').selectOption(name)
    await menu()
    await range(/Caudal entrante/,100)
    await range('Apertura del distribuidor 2',50)
    await range('Apertura del distribuidor 3',0)
    assert.match(await text(),/17,69 MW/)
    const speeds=await page.evaluate(async()=>{
      const stage=document.querySelector('three-d-stage')
      const machines=[1,2,3].map(k=>stage._scene.getObjectByName('Kaplan_'+k))
      const rotors=machines.map(m=>m.getObjectByName('rodete_y_eje'))
      const sum=[0,0,0]
      let last,elapsed=0,frames=0
      const original=stage.onFrame
      await new Promise(resolve=>{
        stage.onFrame=(dt,t)=>{
          const now=performance.now(),a=rotors.map(o=>o.rotation.y)
          original(dt,t)
          // Para medir giros por diferencias de ángulo hacen falta muestras a menos de una vuelta.
          if(last && now-last<760){
            elapsed+=(now-last)/1000
            rotors.forEach((o,i)=>sum[i]+=(o.rotation.y-a[i]+Math.PI*2)%(Math.PI*2))
            frames++
          }
          last=now
          if(elapsed>1.8){ stage.onFrame=original; resolve() }
        }
      })
      return {rpm:sum.map(s=>Math.round(s*30/Math.PI/elapsed)),fps:Math.round(frames/elapsed),stream:machines.map(m=>m.getObjectByName('trazadores').count)}
    })
    console.log(speeds)
    assert.deepEqual(speeds.rpm,[75,75,0])
    assert.equal(speeds.stream[2],0)
    // Forzar un cuadro de 550 ms, más largo que el recorte anterior de 500 ms.
    const slow=await page.evaluate(()=>new Promise(resolve=>{
      const stage=document.querySelector('three-d-stage')
      const runner=stage._scene.getObjectByName('Kaplan_1').getObjectByName('rodete_y_eje')
      const original=stage.onFrame
      stage.onFrame=(dt,t)=>{
        original(dt,t)
        const start=performance.now(), before=runner.rotation.y
        while(performance.now()-start<550){}
        original(dt,t)
        const elapsed=performance.now()-start
        stage.onFrame=original
        resolve({elapsed,rpm:((runner.rotation.y-before+2*Math.PI)%(2*Math.PI))*30000/(Math.PI*elapsed)})
      }
    }))
    console.log('Cuadro lento',slow)
    assert(Math.abs(slow.rpm-75)<1)

    await page.getByRole('checkbox',{name:/Manual/}).check()
    await range('Apertura del distribuidor 1',0)
    await range('Apertura del distribuidor 2',0)
    await range('Apertura del vertedero',50)
    await range('Nivel del embalse',18.5)
    await page.waitForTimeout(600)
    assert.match(await text(),/0,00 MW · 0,0000 MWh/)
    assert.match(await text(),/El embalse baja/)
    await range('Nivel del embalse',16)
    await range(/Caudal entrante/,2)
    for(const i of [1,2,3])await range('Apertura del distribuidor '+i,100)
    await page.waitForTimeout(400)
    assert.match(await text(),/Nivel mínimo del embalse/)
    await range('Rendimiento global',0)
    assert.match(await text(),/0,00 MW/)
    await tab('Medidas')
    assert(await page.locator('.lab canvas').isVisible())
    await tab('Escena')
    for(const q of ['Alta','Baja','Media']){await page.getByLabel('Calidad gráfica').selectOption(q);await page.waitForTimeout(210)}
    await tab('Sonido ambiente');await tab('Silenciar sonido')
    await page.getByLabel('Lluvia local').check()
    await menu()
    const views=await page.getByLabel('Vistas y componentes').locator('option').allTextContents()
    for(const v of views.slice(1)){
      await view(v)
      await page.waitForTimeout(170)
    }
    console.log(views.length-1,'vistas')
    for(const [width,height] of [[320,573],[390,800],[820,440],[1280,720]]){
      await page.setViewportSize({width,height});await menu()
      await tab('Caudales')
      await page.waitForTimeout(380)
      const [c,m]=await Promise.all(['three-d-stage canvas','#natura-controls-panel'].map(s=>page.locator(s).first().boundingBox()))
      assert(c.x>=m.x+m.width-1 || c.y+c.height<=m.y+1,JSON.stringify({c,m}))
      assert(await page.locator('#natura-controls-panel').evaluate(p=>p.scrollWidth<=p.clientWidth+1))
      await menu()
    }
    assert.deepEqual(errors,[])
    console.log('Chrome OK')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
