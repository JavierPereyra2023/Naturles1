// Fidelidad mecánica, electromagnética e hidráulica de las unidades Kaplan.
// Uso: node __tools__/central-fidelidad.cjs <carpeta_de_capturas>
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
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(0,240))})
    page.setDefaultTimeout(15000)
    await page.goto(pathToFileURL(pagePath).href)
    await page.waitForSelector('three-d-stage canvas');await page.waitForTimeout(1500)
    const menu=()=>page.click('#natura-controls-toggle')
    const panel=()=>page.locator('.lab .tabs').isVisible()
    const abrir=async()=>{if(!await panel())await menu()}
    const cerrar=async()=>{if(await panel())await menu()}
    const range=(name,value)=>page.getByRole('slider',{name}).fill(String(value))
    const modo=async m=>{await page.getByRole('button',{name:m,exact:true}).click();await page.waitForTimeout(1500)}
    const shot=name=>page.locator('three-d-stage canvas').first().screenshot({path:path.join(out,name+'.png')})

    // Mide durante ~1,5 s el giro (en el mundo) del rodete, el eje y el rotor, y si el
    // estator y las bobinas se mueven. También registra la fem de una bobina.
    const medir=(unidad=1)=>page.evaluate(async unidad=>{
      const s=document.querySelector('three-d-stage'),T=s._THREE
      const g=s._scene.getObjectByName('Kaplan_'+unidad)
      const piezas={rodete:g.getObjectByName('rodete_y_eje'),eje:g.getObjectByName('eje_vertical'),rotor:g.getObjectByName('rotor_del_generador')}
      const fijas=[g.getObjectByName('estator'),g.getObjectByName('bobina_fija_0'),g.getObjectByName('bobina_fija_9'),g.getObjectByName('distribuidor')]
      const q=new T.Quaternion(),e=new T.Euler(),x=new T.Vector3()
      // Ángulo de giro alrededor del eje vertical a partir de la matriz de mundo.
      const ang=o=>{o.updateWorldMatrix(true,false);x.set(1,0,0).transformDirection(o.matrixWorld);return Math.atan2(-x.z,x.x)}
      const fijo0=fijas.map(o=>{o.updateWorldMatrix(true,false);return o.matrixWorld.clone()})
      const suma={rodete:0,eje:0,rotor:0},fem=[]
      let last=null,prev=null,elapsed=0
      const original=s.onFrame
      await new Promise(res=>{
        s.onFrame=(dt,t)=>{
          original(dt,t)
          const now=performance.now(),a={}
          for(const k in piezas)a[k]=ang(piezas[k])
          if(prev && now-last<700){
            elapsed+=(now-last)/1000
            for(const k in piezas)suma[k]+=(a[k]-prev[k]+4*Math.PI)%(2*Math.PI)
          }
          const b=g.getObjectByName('bobina_fija_0');fem.push(b.userData.fem)
          prev=a;last=now
          if(elapsed>1.5){s.onFrame=original;res()}
        }
      })
      const movidas=fijas.map((o,i)=>{o.updateWorldMatrix(true,false);return !o.matrixWorld.equals(fijo0[i])})
      const rpm={};for(const k in suma)rpm[k]=+(suma[k]*30/Math.PI/elapsed).toFixed(2)
      const d=g.getObjectByName('distribuidor').getObjectByName('alabe_directriz')
      return {rpm,movidas,fem,alabe:+d.rotation.y.toFixed(4),
        mw:document.querySelector('.lab header strong').textContent}
    },unidad)

    await menu()
    await range('Apertura del distribuidor 1',50)
    await range('Apertura del distribuidor 3',0)
    await menu();await page.waitForTimeout(3500)

    // 1. Sincronismo mecánico y consistencia entre los tres modos y las vistas individuales.
    const vistas={}
    for(const m of ['Realista','Rayos X','Corte']){await modo(m);vistas[m]=await medir(1)}
    await page.getByLabel('Vistas y componentes').selectOption('Ver hélices');await page.waitForTimeout(1500);vistas['Hélices']=await medir(1)
    await abrir();await page.getByRole('button',{name:'Escena',exact:true}).click();await page.getByRole('button',{name:'Perfil 1',exact:true}).click();await cerrar();await page.waitForTimeout(1500);vistas['Perfil 1']=await medir(1)
    await shot('30-perfil-unidad-1')
    for(const [v,r] of Object.entries(vistas)){
      console.log(v,r.rpm,'piezas fijas movidas:',r.movidas.join(','),'álabe',r.alabe,'·',r.mw)
      for(const k of ['rodete','eje','rotor'])assert(Math.abs(r.rpm[k]-75)<1.5,`${v}: ${k} gira a ${r.rpm[k]} rpm`)
      assert(Math.abs(r.rpm.rodete-r.rpm.rotor)<.05&&Math.abs(r.rpm.rodete-r.rpm.eje)<.05,`${v}: rodete, eje y rotor giran juntos`)
      assert(!r.movidas.some(Boolean),`${v}: estator, bobinas y distribuidor quedan fijos`)
    }
    const base=Object.values(vistas)[0]
    for(const [v,r] of Object.entries(vistas)){
      assert.equal(r.alabe,base.alabe,`${v}: mismo ángulo del distribuidor`)
      assert.equal(r.mw.replace(/·.*$/,''),base.mw.replace(/·.*$/,''),`${v}: misma potencia en el panel`)
    }

    // 2. Coherencia electromagnética (lección Generador, unidad 1).
    await abrir();await page.getByRole('button',{name:'Guía',exact:true}).click();await page.getByRole('button',{name:'Generador',exact:true}).click();await cerrar();await page.waitForTimeout(2200)
    await shot('31-generador')
    const em=await page.evaluate(()=>{
      const s=document.querySelector('three-d-stage'),T=s._THREE,g=s._scene.getObjectByName('Kaplan_1')
      const runner=g.getObjectByName('rodete_y_eje'),c=new T.Vector3(4,17,runner.position.z)
      const wp=o=>o.getWorldPosition(new T.Vector3()).sub(c)
      const N=g.getObjectByName('polo_norte'),S=g.getObjectByName('polo_sur')
      const n=wp(N),sp=wp(S)
      const lineas=[];g.traverse(o=>{if(o.name==='campo_simbólico')lineas.push(o)})
      const cerradas=lineas.map(o=>{
        const p=o.geometry.parameters,c0=p.path.getPoint(0),c1=p.path.getPoint(1)
        // Sale por el polo N (x>0, a radio ~2,65), pasa afuera del rotor y vuelve por dentro del núcleo.
        let rmax=0,cruzaNucleo=false
        for(let k=0;k<=200;k++){const q=p.path.getPoint(k/200),r=Math.hypot(q.x,q.z);rmax=Math.max(rmax,r);if(r<1&&Math.abs(q.x)<.5)cruzaNucleo=true}
        return p.closed&&c0.distanceTo(c1)<1e-6&&rmax>3.9&&cruzaNucleo
      })
      const flechas=[];g.traverse(o=>{if(o.name==='sentido_del_campo'){const d=new T.Vector3(0,1,0).applyQuaternion(o.quaternion);flechas.push(o.position.x>2.4&&d.x>0)}})
      const bob=[];g.traverse(o=>{if(/^bobina_fija_/.test(o.name))bob.push(o)})
      const th=runner.rotation.y
      const err=Math.max(...bob.map(b=>Math.abs(b.userData.fem-Math.sin(b.userData.angulo+th))))
      // Radios: polos dentro de las bobinas, rotor dentro del estator.
      const box=o=>new T.Box3().setFromObject(o)
      const radio=(o,f)=>{const b=box(o),pts=[];for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])pts.push(Math.hypot(x-c.x,z-c.z));return f(...pts)}
      return {anguloPolos:+(Math.abs(Math.atan2(n.z,n.x)-Math.atan2(sp.z,sp.x))%(2*Math.PI)).toFixed(3),
        lineas:lineas.length,cerradas:cerradas.every(Boolean),flechas:flechas.length&&flechas.every(Boolean),errFem:err,
        poloExt:Math.max(n.length(),sp.length())+.27,bobinaInt:Math.min(...bob.map(b=>wp(b).length()))-.32-.095}
    })
    console.log('generador',em)
    assert(Math.abs(em.anguloPolos-Math.PI)<.01,'N y S opuestos')
    assert(em.lineas===6&&em.cerradas,'Líneas de campo cerradas de N a S por afuera y de S a N por el núcleo')
    assert(em.flechas,'El campo sale del polo norte')
    assert(em.errFem<.05,'fem = ω·sen(φ+θ) en cada bobina')
    assert(em.poloExt<em.bobinaInt,'Entrehierro entre polos y bobinas')
    const fem1=(await medir(1)).fem
    assert(Math.min(...fem1)<-.5&&Math.max(...fem1)>.5,'La tensión alterna de signo al girar')
    await abrir();await page.getByRole('button',{name:'Caudales',exact:true}).click();await range('Apertura del distribuidor 1',0);await cerrar();await page.waitForTimeout(3000)
    const parado=await medir(1)
    console.log('unidad 1 cerrada',parado.rpm,'fem máx',Math.max(...parado.fem.map(Math.abs)))
    assert(parado.rpm.rotor===0&&Math.max(...parado.fem.map(Math.abs))===0,'Sin giro no hay tensión inducida')
    await abrir();await page.getByRole('button',{name:'Caudales',exact:true}).click();await range('Apertura del distribuidor 1',100);await cerrar()

    // 3. Trayectorias hidráulicas y geometría (modo rayos X, con trazadores visibles).
    await page.getByLabel('Vistas y componentes').selectOption('Vista general');await page.waitForTimeout(800)
    await modo('Rayos X');await page.waitForTimeout(2500)
    const hid=await page.evaluate(()=>{
      const s=document.querySelector('three-d-stage'),T=s._THREE,res=[]
      for(const k of [1,2]){
        const g=s._scene.getObjectByName('Kaplan_'+k),duct=g.getObjectByName('conducto_Kaplan')
        duct.updateWorldMatrix(true,false)
        const P=duct.geometry.attributes.position,v=new T.Vector3(),anillos=[]
        for(let r=0;r<P.count/49;r++){
          const c=new T.Vector3(),pts=[]
          for(let j=0;j<48;j++){v.fromBufferAttribute(P,r*49+j).applyMatrix4(duct.matrixWorld);pts.push(v.clone());c.add(v)}
          c.multiplyScalar(1/48);anillos.push({c,r:pts.reduce((a,p)=>a+p.distanceTo(c),0)/48})
        }
        const dentro=(p,margen)=>{let best=1e9,ri=0;for(const a of anillos){const d=a.c.distanceTo(p);if(d<best){best=d;ri=a.r}}return best<ri-margen}
        const inst=(name,margen)=>{
          const m=g.getObjectByName(name),M=new T.Matrix4(),p=new T.Vector3();let ok=0,n=0
          m.updateWorldMatrix(true,false)
          for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);p.setFromMatrixPosition(M).applyMatrix4(m.matrixWorld);n++;if(dentro(p,margen))ok++}
          return {n,ok}
        }
        const runner=g.getObjectByName('rodete_y_eje'),eje=runner.getWorldPosition(new T.Vector3())
        // Tubo de aspiración: desde el rodete hasta la boca, el radio nunca disminuye.
        const i0=anillos.findIndex(a=>a.c.y<eje.y-.01)
        let monotono=true;for(let i=i0+1;i<anillos.length;i++)if(anillos[i].r<anillos[i-1].r-1e-3)monotono=false
        // Palas del rodete dentro del conducto y por debajo del distribuidor.
        let rPala=0,yPala=-1e9;const w=new T.Vector3()
        runner.traverse(o=>{if(/^alabe_/.test(o.name)){o.updateWorldMatrix(true,false);const A=o.geometry.attributes.position;for(let j=0;j<A.count;j++){w.fromBufferAttribute(A,j).applyMatrix4(o.matrixWorld);rPala=Math.max(rPala,Math.hypot(w.x-eje.x,w.z-eje.z));yPala=Math.max(yPala,w.y)}}})
        const dist=new T.Box3().setFromObject(g.getObjectByName('distribuidor'))
        const est=g.getObjectByName('estator')
        res.push({unidad:k,trazadores:inst('trazadores',.2),estela:inst('estela_del_rodete',.05),
          radioRodete:+anillos[i0].r.toFixed(2),radioBoca:+anillos.at(-1).r.toFixed(2),monotono,
          rPala:+rPala.toFixed(3),yPala:+yPala.toFixed(2),yDistribuidor:+dist.min.y.toFixed(2),rDistMax:+Math.max(dist.max.x-eje.x,eje.x-dist.min.x).toFixed(2),
          rRotor:g.getObjectByName('rotor_del_generador').geometry.parameters.radiusTop,rEstatorInt:+(est.geometry.parameters.radius-est.geometry.parameters.tube).toFixed(2),
          colores:[g.getObjectByName('alabe_directriz').material.color.getHexString(),runner.getObjectByName('alabe_1').material.color.getHexString()]})
      }
      return res
    })
    for(const h of hid){
      console.log(h)
      assert(h.trazadores.n>20&&h.trazadores.ok===h.trazadores.n,`Unidad ${h.unidad}: trazadores dentro del conducto`)
      assert(h.estela.ok===h.estela.n,`Unidad ${h.unidad}: estela del rodete dentro del tubo`)
      assert(h.monotono&&h.radioBoca/h.radioRodete>1.25,`Unidad ${h.unidad}: tubo de aspiración con ensanche progresivo`)
      assert(h.rPala<h.radioRodete,`Unidad ${h.unidad}: palas sin tocar la pared`)
      assert(h.yPala<h.yDistribuidor,`Unidad ${h.unidad}: distribuidor arriba del rodete, sin cruzarse`)
      assert(h.rDistMax<h.radioRodete,`Unidad ${h.unidad}: distribuidor dentro del conducto`)
      assert(h.rRotor<h.rEstatorInt,`Unidad ${h.unidad}: entrehierro entre rotor y estator`)
      assert.notEqual(h.colores[0],h.colores[1],'Distribuidor y rodete con colores distintos')
    }
    await page.evaluate(()=>{const s=document.querySelector('three-d-stage');s._camera.position.set(30,6,-8);s._controls.target.set(4,2,17);s._controls.update()})
    await page.waitForTimeout(500);await shot('32-rayos-conductos')
    console.log(errors.length?errors:'sin errores');assert.deepEqual(errors,[])
    console.log('OK fidelidad')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
