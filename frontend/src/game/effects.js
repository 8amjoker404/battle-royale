import * as T from "three";

// All blades share one draw call. Wind deforms only the tips.
export function hillside(scene, height, rnd) {
  const blades = [],
    colors = [];
  for (let i = 0; i < 13500; i++) {
    const x = rnd() * 244 - 122,
      z = rnd() * 236 - 118,
      y = height(x, z);
    if (y < 0.15 || Math.hypot(x, z) > 130) continue;
    for (let j = -2; j <= 2; j++) {
      const foot = x + j * 0.105,
        h = 0.14 + rnd() * 0.34,
        dy = height(foot, z) - 0.035;
      blades.push(
        foot - 0.055,
        dy,
        z,
        foot + 0.055,
        dy,
        z,
        foot + j * 0.07,
        dy + h,
        z + 0.06,
      );
      colors.push(0.1, 0.24, 0.03, 0.1, 0.24, 0.03, 0.52, 0.77, 0.13);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const clock = { value: 0 };
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock;
    shader.vertexShader =
      "uniform float windTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 float gust=sin(position.x*.83+position.z*.41+windTime*2.4);
 transformed.x+=color.g>.5 ? .12*gust+.05*sin(position.z*3.+windTime*4.) : 0.;
 `,
      );
  };
  scene.add(new T.Mesh(geometry, mat));
  return (t) => (clock.value = t);
}
export function current(scene, stream) {
  const uniforms = { time: { value: 0 } };
  const water = new T.Mesh(
    stream,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `
 uniform float time;
 varying vec3 vPoint;
 void main(){
 vec3 p=position;
 p.y+=.035*sin(p.x*3.+p.z*1.5-time*3.)+.02*sin(p.z*4.-time*4.);
 vPoint=p;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 uniform float time;
 varying vec3 vPoint;
 void main(){
 float x=vPoint.x,z=vPoint.z;
 float edge=abs(x-32.-2.*sin(z*.065));
 float w=sin(7.*z-time*6.+sin(x*4.+time)+sin(z*1.9+x))*.5+.5;
 float glints=smoothstep(.89,1.,w)*smoothstep(.2,1.,sin(x*3.1+z*1.4-time));
 vec3 col=mix(vec3(.008,.29,.54),vec3(.062,.78,.72),smoothstep(.1,4.4,edge));
 col+=.033*w+glints*.42;
 col=mix(col,vec3(.75,1.,.97),smoothstep(3.55,4.55,edge+w*.25)*.8);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(water);
  return (t) => (uniforms.time.value = t);
}
export function footsteps(scene) {
  const pool = Array.from({ length: 9 }, () => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.86, 1, 36),
      new T.MeshBasicMaterial({
        color: 0xe6ffff,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    const positions = new T.BufferAttribute(new Float32Array(36), 3);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", positions);
    const spray = new T.Points(
      geometry,
      new T.PointsMaterial({
        size: 0.085,
        transparent: true,
        depthWrite: false,
      }),
    );
    spray.frustumCulled = false;
    spray.visible = ring.visible = false;
    scene.add(ring, spray);
    return { ring, spray, positions, age: 2 };
  });
  let next = 0;
  function emit(p, wet, force) {
    const f = pool[next++ % pool.length];
    f.age = 0;
    f.wet = wet;
    f.force = force;
    f.ring.position.set(p.x, -0.125, p.z);
    f.spray.position.set(p.x, wet ? -0.14 : p.y + 0.06, p.z);
    f.spray.material.color.set(wet ? 0xd1ffff : 0xecd293);
  }
  function update(dt) {
    for (const f of pool) {
      if (f.age >= 1) continue;
      f.age = Math.min(1, f.age + dt * 1.55);
      const { age, wet, force, ring, spray, positions } = f;
      ring.visible = wet && age < 1;
      ring.scale.setScalar(0.1 + age * force * 1.15);
      ring.material.opacity = 0.84 * (1 - age);
      spray.visible = age < 0.72;
      if (!spray.visible) continue;
      spray.material.opacity = (wet ? 0.85 : 0.46) * (1 - age / 0.72);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          r = (0.12 + age * (0.56 + i * 0.065)) * force;
        positions.setXYZ(
          i,
          Math.sin(a) * r,
          age * (0.72 - age) * force * (wet ? 2.6 + i * 0.19 : 1.16),
          Math.cos(a) * r,
        );
      }
      positions.needsUpdate = true;
    }
  }
  return { emit, update };
}
