import * as T from "three"
const {lerp,smoothstep}=T.MathUtils
const V=T.Vector3
const step=(t,a,b)=>smoothstep(t,a,b)

// Snapshot the actual pose so that a fall can start mid-stride or mid-jump.
export function collapse(actor,map,source){
 const {rig,mesh,g,p}=actor
 const {hips,torso,head,limbs,eyes,blaster}=rig
 const initialY=p.y,ground=map.height(p.x,p.z),initialHip=hips.position.y
 const prone=actor.stance==='prone'||hips.rotation.x>1
 const side=source&&source!==actor?Math.sign((p.x-source.p.x)*Math.cos(g.rotation.y)-(p.z-source.p.z)*Math.sin(g.rotation.y))||1:actor.i%2?1:-1
 const forward=new V(Math.sin(g.rotation.y),0,Math.cos(g.rotation.y))
 const slope=Math.atan((map.height(p.x+forward.x,p.z+forward.z)-map.height(p.x-forward.x,p.z-forward.z))*.5)
 const rest=Math.PI/2-slope
 const start=new Map(mesh.skeleton.bones.map(b=>[b,b.rotation.clone()]))
 const weapon=blaster.rotation.x
 mesh.visible=g.visible=true
 actor.bar.visible=false
 return t=>{
   const recoil=Math.sin(Math.PI*Math.min(1,t/.31))
   const knees=step(t,.07,.53)
   const fall=step(t,.38,.98)
   const settle=step(t,.96,1.22)
   const bounce=Math.sin(Math.PI*settle)
   const blend=step(t,0,.38)
   const dip=prone?initialHip:Math.min(.54,initialHip)
   const curl=(prone?0:knees)*(1-fall)
   p.y=lerp(initialY,ground,step(t,0,.41))
   hips.position.y=lerp(lerp(initialHip,dip,knees),.26,fall)+bounce*.043
   hips.rotation.x=lerp(start.get(hips).x,rest,fall)-bounce*.065
   hips.rotation.y=start.get(hips).y*(1-fall)
   torso.rotation.x=lerp(start.get(torso).x,.016,blend)+curl*.48-recoil*.23
   torso.rotation.z=lerp(start.get(torso).z,side*.07,blend)+side*(recoil*.22+curl*.25)
   head.rotation.x=lerp(start.get(head).x,-.25,blend)+curl*.57-recoil*.12
   head.rotation.y=lerp(start.get(head).y,side*1.13,fall)
   for(const {eye} of eyes)eye.scale.y=Math.max(.055,1-step(t,0,.19))
   for(const {s,leg,knee,ankle,arm,elbow,hand} of limbs){
     const stagger=step(t,.08+(side===s?.08:0),.52)
     leg.rotation.x=lerp(start.get(leg).x,.04,stagger)-curl*(.96+s*.18)
     leg.rotation.z=lerp(start.get(leg).z,s*.19,fall)
     knee.rotation.x=lerp(start.get(knee).x,.21,stagger)+curl*1.83+bounce*.38
     ankle.rotation.x=lerp(start.get(ankle).x,-.85,fall)
     arm.rotation.x=lerp(start.get(arm).x,-.25,blend)+recoil*.19
     arm.rotation.z=lerp(start.get(arm).z,s*(1.14+s*side*.47),step(t,.03,.83))
     elbow.rotation.x=lerp(start.get(elbow).x,-.31,fall)-curl*.33
     hand.rotation.x=lerp(start.get(hand).x,.38,fall)
   }
   blaster.rotation.x=weapon+knees*.95
   blaster.visible=t<.47
   mesh.material.emissive.setHex(0xff7646)
   mesh.material.emissiveIntensity=.86*(1-step(t,0,.24))
   mesh.material.userData.fade.value=step(t,1.26,1.95)
   if(t>=1.96)g.visible=true
 }
}

export function eliminationFX(scene,map,players,audio,fx){
 const active=new Map()
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 function update(dt){
   for(const a of players){
     if(!a.eliminated||a.fallStarted)continue
     a.fallStarted=true
     const pose=collapse(a,map,a.fatalSource)
     const ground=map.height(a.p.x,a.p.z)
     const marker=new T.Group()
     const slab=new T.Mesh(
       new T.BoxGeometry(.62,.78,.14),
       new T.MeshStandardMaterial({color:0x5b6470,roughness:.82,metalness:.08})
     )
     slab.position.y=.39
     slab.rotation.z=Math.sign(a.i%2-.5)*.035
     const cap=new T.Mesh(
       new T.BoxGeometry(.76,.11,.22),
       new T.MeshStandardMaterial({color:0x777f88,roughness:.72})
     )
     cap.position.y=.82
     marker.add(slab,cap)
     marker.position.set(a.p.x,ground,a.p.z)
     marker.rotation.y=a.i*.73
     marker.visible=false
     scene.add(marker)
     const count=28,geom=new T.BufferGeometry(),vertices=new T.BufferAttribute(new Float32Array(count*3),3)
     geom.setAttribute('position',vertices)
     const sparks=new T.Points(geom,new T.PointsMaterial({color:a.i?0xffc343:0x82eaff,transparent:true,size:.086,depthWrite:false,blending:T.AdditiveBlending}))
     sparks.frustumCulled=false
     scene.add(sparks)
     active.set(a,{pose,sparks,vertices,marker,age:0})
   }
   for(const [a,event] of active){
     const {pose,sparks,vertices,marker}=event
     const t=event.age+=dt
     pose(t)
     if(t>=1.55)marker.visible=true
     if(t>=.91&&t-dt<.91){
       const wet=a.p.y<-.17
       fx.emit(a.p,wet,1.35)
       audio.play(wet?'splash':'land',.72/(1+a.p.distanceTo(players[0].p)*.1))
     }
     const f=step(t,1.08,2.05)
     sparks.visible=f>0&&!reduced
     if(sparks.visible){
       sparks.position.copy(a.p)
       sparks.material.opacity=Math.sin(f*Math.PI)
       for(let i=0;i<vertices.count;i++){
         const r=.18+(i%5)*.14+f*.44
         vertices.setXYZ(i,Math.sin(i*2.4)*r,.24+f*(.7+i%7*.22),Math.cos(i*2.4)*r)
       }
       vertices.needsUpdate=true
     }
     if(t>=2.06){
       scene.remove(sparks);sparks.geometry.dispose();sparks.material.dispose()
       active.delete(a)
     }
   }
 }
 return update
}

// Follow the local player only after the outcome has been decided.
export function endCamera(cam,me,map,win){
 const from=cam.position.clone(),rotation=cam.quaternion.clone()
 const fov=cam.fov
 const focus=me.p.clone()
 focus.y=map.height(focus.x,focus.z)+(win?1.1:.43)
 const offset=from.clone().sub(focus)
 const end=focus.clone().add(new V(offset.x*.89,win?1.33:3.1,offset.z*.89))
 const ray=new T.Ray(focus,end.clone().sub(focus).normalize()),hit=new V()
 for(const w of map.walls)if(ray.intersectBox(w,hit)&&hit.distanceTo(focus)<end.distanceTo(focus))end.copy(hit).lerp(focus,.14)
 const target=cam.clone()
 target.position.copy(end)
 target.lookAt(focus)
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 return age=>{
   if(reduced)return
   const amount=step(age,.08,1.8)
   cam.position.lerpVectors(from,end,amount)
   cam.quaternion.slerpQuaternions(rotation,target.quaternion,amount)
   cam.fov=lerp(fov,win?50:56,amount)
   cam.updateProjectionMatrix()
 }
}
