// Captura el vertedero con distintas aperturas: node __tools__/spill-shot.cjs <carpeta> [etiqueta]
const {chromium}=require('playwright')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const pagePath=path.join(__dirname,'../modelo3D_represa/Represa Hidroelectrica 3D (standalone).html')
const out=process.argv[2]||'.', tag=process.argv[3]||'shot'
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:1200,height:780}})
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(pagePath).href)
    await page.waitForSelector('three-d-stage canvas')
    const range=(name,value)=>page.getByRole('slider',{name}).fill(String(value))
    await page.click('#natura-controls-toggle')
    await page.getByRole('checkbox',{name:/Manual/}).check()
    await page.click('#natura-controls-toggle')
    const cams={lado:[43,25,-12,2,10,0],frente:[60,14,-40,4,6,-4],cerca:[26,16,-24,0,8,-2]}
    for(const g of [15,50,100]){
      await page.click('#natura-controls-toggle')
      await range('Apertura del vertedero',g)
      await page.click('#natura-controls-toggle')
      for(const [name,c] of Object.entries(cams)){
        await page.evaluate(c=>{const s=document.querySelector('three-d-stage');const cam=s._camera;cam.position.set(c[0],c[1],c[2]);const ctl=s._controls;if(ctl){ctl.target.set(c[3],c[4],c[5]);ctl.update()}else cam.lookAt(c[3],c[4],c[5])},c)
        await page.waitForTimeout(700)
        await page.locator('three-d-stage canvas').first().screenshot({path:path.join(out,`${tag}-${g}-${name}.png`)})
      }
    }
    console.log(errors.length?errors:'sin errores')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
