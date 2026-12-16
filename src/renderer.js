// Batch static geometry by opacity. Camera movement only changes uniforms.
function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(type, code) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, '#version 300 es\nprecision highp float;\n' + code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program, sh);
    gl.deleteShader(sh);
  }
  shader(
    gl.VERTEX_SHADER,
    `
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 color;
 layout(location=3) in vec4 info;
 uniform vec3 right, up, direction;
 uniform vec4 projection;
 uniform float targetY;
 out vec3 N, P, base;
 flat out vec4 meta;
 void main(){
 vec3 v=position-vec3(0.,targetY,0.);
 gl_Position=vec4(vec2(dot(v,right),dot(v,up))*projection.xy+projection.zw,-dot(v,direction)/32.,1.);
 N=normal; P=position; base=color; meta=info;
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
 in vec3 N, P, base;
 flat in vec4 meta;
 uniform highp sampler3D field, occupancy;
 uniform sampler2D mural;
 uniform float ambient, intensity, alpha;
 uniform float power[${circuits.length}];
 out vec4 pixel;
 float irradiance(vec3 uv){
 vec4 light=texture(field,uv);
 vec3 incoming=(light.rgb-128./255.)*10.;
 return max(0.,light.a*1.35+.73*dot(incoming,N));
 }
 void main(){
 vec3 local=P+N*.048;
 float h=clamp((local.y-meta.y)*10.,0.,31.);
 vec3 uv=vec3(local.xz/9.+.5,(meta.x*64.+h+.5)/128.);
 vec3 direct=vec3(1.,.72,.44)*irradiance(uv)+vec3(1.,.55,.25)*irradiance(uv+vec3(0.,0.,.25));
 float sun=.5+.35*max(0.,dot(N,vec3(-.48,.8,.36)))+.18*N.y+.1*max(0.,N.x);
 vec3 albedo=base;
 if(meta.w==1.)albedo=texture(mural,vec2((P.z+3.558647)/4.859515,1.-(P.y-meta.y)/2.55)).rgb;
 // Filtered occupancy along the normal approximates contact shadows.
 vec3 coord=vec3(P.xz/9.+.5,(P.y-meta.y)/8.+meta.x*.5);
 vec3 ray=N.xzy/vec3(9.,9.,8.);
 float nearAO=textureLod(occupancy,coord+ray*.083,1.35).r;
 float farAO=textureLod(occupancy,coord+ray*.20,2.7).r;
 float ao=clamp(1.-nearAO*.72-farAO*.85,.35,1.);
 vec3 radiance=albedo*albedo*(sun*ambient*vec3(.94,.99,1.12)+direct*intensity*.68)*ao;
 if(meta.z>=0.){
 float lit=power[int(meta.z)];
 radiance=mix(vec3(.09),vec3(3.,1.95,.79),lit);
 }
 if(meta.w==2.)radiance+=vec3(.002,.16,.66);
 // Smooth shoulder retains detail close to fixtures.
 vec3 result=sqrt(radiance/(1.+.87*radiance)*1.22);
 pixel=vec4(result,alpha);
 }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u = Object.fromEntries(
    [
      'right',
      'up',
      'direction',
      'projection',
      'targetY',
      'ambient',
      'intensity',
      'alpha',
      'power',
      'field',
      'mural',
      'occupancy',
    ].map((k) => [k, gl.getUniformLocation(program, k)]),
  );
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [3, 3, 3, 4].forEach((size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 52, 12 * i);
  });
  function texture(unit, type) {
    gl.activeTexture(unit);
    gl.bindTexture(type, gl.createTexture());
    gl.texParameteri(type, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(type, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(type, axis, gl.CLAMP_TO_EDGE);
  }
  texture(gl.TEXTURE1, gl.TEXTURE_2D);
  gl.uniform1i(u.mural, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([240, 240, 240, 255]),
  );
  function loadMural() {
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, muralImg);
    gl.activeTexture(gl.TEXTURE0);
    draw();
  }
  if (muralImg.naturalWidth) loadMural();
  else muralImg.addEventListener('load', loadMural);
  texture(gl.TEXTURE2, gl.TEXTURE_3D);
  gl.uniform1i(u.occupancy, 2);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  gl.texStorage3D(gl.TEXTURE_3D, 8, gl.R8, 128, 128, 128);
  const voxels = new Uint8Array(128 ** 3);
  function occupy(o) {
    if (
      !['wall', 'door', 'furniture', 'stair', 'floor'].includes(o.k) ||
      o.lightEmitter ||
      o.poly ||
      o.absoluteY
    )
      return;
    const cell = (x) => Math.round((x / 9 + 0.5) * 128);
    const x0 = cell(o.x - o.w / 2),
      x1 = cell(o.x + o.w / 2);
    const z0 = cell(o.z - o.d / 2),
      z1 = cell(o.z + o.d / 2);
    for (let y = Math.max(0, Math.round(o.y * 16)); y < Math.min(64, Math.round((o.y + o.h) * 16)); y++) {
      for (let z = z0; z < z1; z++) {
        const start = ((o.l * 64 + y) * 128 + z) * 128;
        voxels.fill(255, start + x0, start + x1);
      }
    }
  }
  texture(gl.TEXTURE0, gl.TEXTURE_3D);
  gl.uniform1i(u.field, 0);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, gridSize, gridSize, gridHeight * 4);
  let opaqueCount = 0,
    glassCount = 0,
    wallCount = 0;
  function build(obs) {
    const solid = [],
      glass = [],
      walls = [];
    voxels.fill(0);
    for (const o of obs) {
      const out =
        house.workspace?.active && isWallSurface(o) ? walls : o.k === 'glass' || o.glassType ? glass : solid;
      occupy(o);
      const { v, faces } = geometry(o);
      const picked = on('highlight') && selected && o.fid === selected;
      const c = parseInt((picked ? '#007bdc' : o.c).slice(1), 16);
      const index = o.lightEmitter ? circuits.findIndex((g) => g.id === o.lightGroup) : -1;
      const attrs = [
        (c >> 16) / 255,
        ((c >> 8) & 255) / 255,
        (c & 255) / 255,
        o.l,
        o.mural ? o.Y : shift(o.l),
        index,
        picked ? 2 : o.mural ? 1 : 0,
      ];
      for (const { ids, n } of faces) {
        for (let j = 1; j < ids.length - 1; j++) {
          for (let i of [ids[0], ids[j], ids[j + 1]]) out.push(...v[i], ...n, ...attrs);
        }
      }
    }
    gl.activeTexture(gl.TEXTURE2);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, 128, 128, 128, gl.RED, gl.UNSIGNED_BYTE, voxels);
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.activeTexture(gl.TEXTURE0);
    opaqueCount = solid.length / 13;
    glassCount = glass.length / 13;
    wallCount = walls.length / 13;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(solid.concat(glass, walls)), gl.STATIC_DRAW);
  }
  function render(c, upload) {
    for (let band = 0; band < 4; band++) {
      if (!(upload & (1 << band))) continue;
      gl.texSubImage3D(
        gl.TEXTURE_3D,
        0,
        0,
        0,
        gridHeight * band,
        gridSize,
        gridSize,
        gridHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        lightField.subarray(band * bandSize, (band + 1) * bandSize),
      );
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(u.right, c.right);
    gl.uniform3fv(u.up, c.up);
    gl.uniform3fv(u.direction, c.dir);
    gl.uniform4f(u.projection, (2 * c.s) / W, (2 * c.s) / H, (2 * panX) / W, (-2 * panY) / H);
    gl.uniform1f(u.targetY, c.targetY);
    gl.uniform1f(u.ambient, daylight());
    gl.uniform1f(u.intensity, brightness());
    gl.uniform1fv(
      u.power,
      circuits.map((g) => (lightOn[g.id] ? Math.min(1, brightness() * 1.5) : 0)),
    );
    gl.uniform1f(u.alpha, 1);
    gl.drawArrays(gl.TRIANGLES, 0, opaqueCount);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.uniform1f(u.alpha, 0.34);
    gl.drawArrays(gl.TRIANGLES, opaqueCount, glassCount);
    if (wallCount && wallOpacity() > 0) {
      // Resolve the nearest surface before blending overlapping finish layers.
      gl.depthMask(true);
      gl.colorMask(false, false, false, false);
      gl.drawArrays(gl.TRIANGLES, opaqueCount + glassCount, wallCount);
      gl.colorMask(true, true, true, true);
      gl.depthMask(false);
      gl.uniform1f(u.alpha, wallOpacity());
      gl.drawArrays(gl.TRIANGLES, opaqueCount + glassCount, wallCount);
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }
  return { build, render };
}
