// Selección de componentes con clic y diseño en pantallas chicas.
// Uso: node __tools__/central-ui.cjs <carpeta_de_capturas>
const {chromium}=require('playwright')
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pagePath=path.join(__dirname,'../modelo3D_represa/Represa Hidroelectrica 3D (standalone).html')
const out=process.argv[2]||'.'
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width:1280,height:760}})
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(pagePath).href)
    await page.waitForSelector('three-d-stage canvas');await page.waitForTimeout(1200)
    const cam=c=>page.evaluate(c=>{const s=document.querySelector('three-d-stage');s._camera.position.set(c[0],c[1],c[2]);s._controls.target.set(c[3],c[4],c[5]);s._controls.update()},c)
    // Proyecta un punto del modelo a la pantalla y hace clic ahí.
    const tocar=async p=>{
      const xy=await page.evaluate(p=>{const s=document.querySelector('three-d-stage'),T=s._THREE,v=new T.Vector3(...p).project(s._camera),r=s._renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},p)
      await page.mouse.click(xy[0],xy[1]);await page.waitForTimeout(250)
      return page.locator('.lab-info strong').first().textContent()
    }
    await cam([60,40,10,10,12,27]);await page.waitForTimeout(600)
    const casos=[[[13.9,25,27],'Sala de máquinas'],[[18.5,19.5,27],'Transformador elevador'],[[-1,14,-.75],'Vertedero']]
    for(const [p,esperado] of casos){
      const t=await tocar(p);console.log(esperado,'→',t);assert.equal(t,esperado)
    }
    const chips=await page.locator('.lab-info .lab-chip').allTextContents();console.log('conceptos',chips)
    assert(chips.length>0)
    await page.locator('three-d-stage canvas').first().screenshot({path:path.join(out,'20-ficha.png')})
    await page.getByRole('button',{name:'Rayos X',exact:true}).click();await page.waitForTimeout(1800)
    await cam([30,14,-6,4,6,17]);await page.waitForTimeout(500)
    const t=await tocar([4,8,17]);console.log('eje en rayos X →',t)
    assert.equal(t,'Eje')
    await page.screenshot({path:path.join(out,'21-rayos-ficha.png')})
    // Celular vertical y apaisado.
    for(const [w,h] of [[390,800],[820,440]]){
      await page.setViewportSize({width:w,height:h});await page.waitForTimeout(700)
      await page.screenshot({path:path.join(out,`22-movil-${w}.png`)})
      const desborde=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)
      assert(!desborde,'Sin desborde horizontal en '+w)
    }
    console.log(errors.length?errors:'sin errores');assert.deepEqual(errors,[])
    console.log('OK interfaz')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
