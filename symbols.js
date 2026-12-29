/* DEVAMARIA00 • Blood / DNA. Three r128. */
const BloodOrbit = (() => {
  const T = THREE, PI = Math.PI, TAU = PI * 2, {cos, sin, pow, abs} = Math
  const vec = (x,y,z=0) => new T.Vector3(x,y,z)
  // One phase for the rigid turn, a second for the torsion of both strands.
  const roll={value:0}, time={value:0}
  const radius=.877
  // Same five-pixel alphabet as the header. Each glyph has its own dark gutter.
  const sheet=document.createElement('canvas')
  sheet.width=200;sheet.height=28
  const ink=sheet.getContext('2d')
  ink.fillStyle='white'
  matrixLogo.digits.forEach((value,i)=>{
    for(let b=0;b<15;b++)if(value&(1<<(14-b)))ink.fillRect(i*20+4*(1+b%3),4*(1+Math.floor(b/3)),4,4)
  })
  const glyphs=new T.CanvasTexture(sheet)
  glyphs.generateMipmaps=false
  glyphs.minFilter=glyphs.magFilter=T.LinearFilter
  const code=`
    uniform sampler2D glyphs;
    uniform float time;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float rune(vec2 uv,vec2 id){
      float digit=floor(hash(id)*10.);
      vec2 cell=fract(uv);
      return texture2D(glyphs,vec2((digit+cell.x)*.1,1.-cell.y)).a;
    }
    // Column velocity, length and phase vary independently. Only the leading
    // character flashes. The body of a trail is a continuous falling sequence.
    vec3 stream(vec2 grid,float columns){
      float col=mod(floor(grid.x),columns);
      float seed=hash(vec2(col,3.8));
      float phase=time/6.2831853;
      float cycles=2.+floor(seed*4.);
      float offset=phase*cycles*9.+seed*21.;
      grid.y-=offset;
      float row=mod(floor(grid.y),9.);
      float age=8.-row;
      float head=step(7.5,row);
      vec2 index=vec2(col+2.,row+floor(phase*18.+seed*9.)*.23);
      float lit=.24+.71*exp(-age*.31)+.17*hash(index);
      return vec3(rune(grid,index),lit,head);
    }`
  function finish(type) {
    return new T.ShaderMaterial({
      defines: { FINISH: type },side:T.FrontSide,transparent:type===2,depthWrite:type!==2,
      uniforms:{roll,time,glyphs:{value:glyphs},radius:{value:radius}},
      vertexShader: `
        uniform float roll,radius;
        varying vec3 n,pos,local;\n        varying float path;
        void main(){
          path=uv.x;\n          vec4 vertex=vec4(position,1.);
          vec3 direction=normal;
          #ifdef USE_INSTANCING
            vertex=instanceMatrix*vertex;
            mat3 im=mat3(instanceMatrix);
            direction=im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
          #endif
          #if FINISH != 2
            // Twist the cross-section around the tangent of the ring.
            // Rods, rivets and ribbons undergo the same transform at every point.
            vec2 radial=normalize(vertex.xy);
            float c=cos(roll),s=sin(roll);
            mat2 rot=mat2(c,s,-s,c);
            vec2 uv=rot*vec2(length(vertex.xy)-radius,vertex.z);
            vertex.xyz=vec3(radial*(radius+uv.x),uv.y);
            float d=dot(direction.xy,radial);
            vec2 normalPlane=rot*vec2(d,direction.z);
            direction=vec3(direction.xy+(normalPlane.x-d)*radial,normalPlane.y);
          #endif
          n=normalize(normalMatrix*direction);
          local=position;
          vec4 p=modelViewMatrix*vertex;
          pos=p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        ${code}
        varying vec3 n,pos,local;\n        varying float path;
        float spot(vec3 r,vec3 d,float k){return pow(max(0.,dot(r,normalize(d))),k);}
        float band(float a,float w){return exp(-a*a/(w*w));}
        // Soft highlight shoulder from XTC Pay Me / fluid-avatar.
        vec3 knee(vec3 c){
          vec3 over=max(c-.69,vec3(0.));
          return min(c,vec3(.69))+.31*(1.-exp(-over/.31));
        }
        void main(){
          vec3 N=normalize(n),V=normalize(-pos),R=reflect(-V,N);
          float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
          float stripe=R.y-.33*R.x+.18*sin(R.z*4.2+pos.x);
          float soft=.52*band(stripe-.34,.22)+.38*band(stripe+.52,.16);
          float redWall=spot(R,vec3(.9,.04,-.2),9.)+.8*spot(R,vec3(-.74,-.3,-.48),7.);
          float key=spot(R,vec3(-.71,.56,.58),34.)+.6*spot(R,vec3(.48,-.68,.37),24.);
          float glint=spot(R,vec3(-.71,.56,.58),215.)+spot(R,vec3(.48,-.68,.37),270.);
          vec3 red=vec3(1.,.017,.043);
          vec3 tint=vec3(1.,.81,.765);
          vec3 c;
          float alpha=1.;
          #if FINISH == 2
            // Optical depth and the displaced rear surface of the turning drop.
            float y=clamp(.5-local.y/1.30,0.,1.);
            float a=atan(local.z,local.x);
            vec3 ray=refract(-V,N,1./1.365);
            float body=pow(clamp(4.*y*(1.-y),.0,1.),.55)*pow(y,1.15)*1.62;
            float depth=body*pow(max(0.,N.z),.56)/max(-ray.z,.4);
            vec2 back=pos.xy+ray.xy*depth*.83;
            float tail=length(back-vec2(.02,-.25));
            float curl=sin(6.*back.y+2.*a+.9*sin(time*2.));
            float streak=3.*a+9.*y+2.35*sin(5.*y+a)+.7*curl;
            float fold=band(sin(streak+.62*ray.x),.28);
            float ripple=band(sin(2.*streak+2.*back.y+sin(time)),.14);
            float caustic=band(tail-.234-.025*curl,.044);
            float inside=band(length(N.xy+vec2(.06,.17))-.78,.095);
            float pool=band(back.y+.08-.046*curl+.16*back.x,.014)*band(back.x-.035,.061);
            float rim=band(length(N.xy)-.954,.05);
            float focus=.57+.43*cos(time*2.+3.*a+2.*y);
            float light=.084+.19*fold+.12*ripple+.18*caustic*focus+.27*inside+.39*pool;
            vec3 under=vec3(.1,.001,.012)+red*(light+.4*soft+.24*redWall+.26*y*y);
            under*=vec3(1.,.86,.8)*exp(-vec3(.33,1.25,1.65)*depth);
            float line=band(R.x+.19*R.y+.77,.085)*smoothstep(-.4,.51,R.y);
            float glimmer=band(R.x-.77,.042)*band(R.y+.41,.29);
            float shine=.39*line+.47*key+.88*glint+.46*glimmer+.13*edge;

            // The rain wraps around the rotating skin. A second, displaced pass
            // is seen through the liquid at a lower intensity.
            float lon=-atan(local.z,local.x-.11*pow(1.-y,4.))/6.2831853+.5;
            vec3 rain=stream(vec2(lon*52.,y*19.),52.);
            vec3 inner=stream(vec2((lon+ray.x*.017)*36.,y*14.+ray.y*1.1),36.);
            float visibility=smoothstep(.03,.46,N.z)*smoothstep(.06,.32,y);
            float codeInk=rain.x*rain.y*visibility;
            vec3 lightInk=vec3(1.27,.048,.083)+rain.z*vec3(.46,.29,.26);
            float banding=band(N.z-.32,.12);
            c=under*(.51-.25*visibility)+red*(.27*rim+.19*redWall+.22*inside*focus+.16*caustic*y+.14*banding);
            c+=red*(1.-smoothstep(.0,.48,y))*(.2+.22*edge);
            c+=lightInk*codeInk+red*inner.x*inner.y*.16*depth;
            c+=tint*shine*.71+vec3(.62,.10,.08)*pow(inside,5.)*smoothstep(.42,.9,y);
            c+=vec3(.69,.17,.1)*pow(caustic,4.)*focus*band(back.x+.09,.045);
            alpha=clamp(.43+.28*(1.-exp(-depth*2.))+.38*codeInk+.23*rim+.44*shine+.22*edge,.43,.98);
          #else
            // Longitude runs along the actual 3D helix. The exposed face of
            // each curved tube carries a line of code, like the site's rain.
            float phase=time/6.2831853;
            float depth=smoothstep(-.24,.24,pos.z+5.);
            float ink=smoothstep(.08,.4,N.z);
            float sheen=band(R.x-.17*R.y+.65,.072);
            float pulse=.5+.5*cos(25.13274*path-time*3.);
            #if FINISH == 0 || FINISH == 1
              vec2 radial=normalize(pos.xy);
              float u=-path*136.-phase*(FINISH==1 ? 68. : 97.);
              float v=.5-dot(N.xy,radial)*.79;
              float id=mod(floor(u),136.);
              float head=mod(id,8.);
              float heat=.19+.26*pulse+.58*exp(-head*.45)+.18*hash(vec2(id,2.1));
              float printed=rune(vec2(u,v),vec2(id,3.+floor(phase*11.)))*ink;
              printed*=smoothstep(-.16,.16,min(v,1.-v));
              vec3 base=FINISH==1 ? vec3(.131,.002,.013) : vec3(.061,.003,.011);
              c=base+red*(.13*soft+.175*redWall+.30*edge+.13*sheen+.09*pulse);
              c+=printed*heat*vec3(1.09,.041,.067);
              c+=step(head,.5)*printed*vec3(.25,.135,.14);
              c+=tint*(.15*key+.14*glint+.066*edge);
              c*=.77+.35*depth;
            #else
              float dash=step(.49,fract(local.y*6.));
              float spark=pow(max(0.,cos(atan(pos.y,pos.x)*4.-time*5.)),8.);
              c=vec3(.084,.001,.012)+red*(.2+.22*dash+.22*spark+.2*soft)+tint*.08*key;
              c*=.67+.34*depth;
            #endif
          #endif
          gl_FragColor=vec4(knee(c),alpha);
        }`
    })
  }
  const [chrome,scarlet,blood,pewter]=[0,1,2,3].map(finish)
  function mesh(parent, geo, mat) {
    const m = new T.Mesh(geo,mat)
    parent.add(m)
    return m
  }
  function geometry(parent, pts, idx, mat, flat=false) {
    let geo = new T.BufferGeometry().setFromPoints(pts)
    geo.setIndex(idx)
    if(flat) geo = geo.toNonIndexed()
    geo.computeVertexNormals()
    return mesh(parent,geo,mat)
  }
  // Rings of vertices, sharing normals across closed seams.
  function surface(parent,mat,rows,cols,fn,closed=false,flat=false) {
    const pts=[],idx=[]
    for(let i=0;i<rows;i++){
      for(let j=0;j<cols;j++){
        pts.push(fn(i,j))
        if(i===rows-1&&!closed) continue
        const base=i*cols, next=((i+1)%rows)*cols, k=(j+1)%cols
        idx.push(base+j,base+k,next+j,base+k,next+k,next+j)
      }
    }
    return geometry(parent,pts,idx,mat,flat)
  }
  function drop(parent,x,y,h,w,z=0) {
    const rows=96, sides=112
    return surface(parent,blood,rows,sides,(i,j)=>{
      const t=i/(rows-1), a=TAU*j/sides
      const radius=w*pow(Math.max(.00002,4*t*(1-t)),.5)*pow(t,1.3)*1.78
      const pool=radius*(1+.029*cos(a*3+5*t)*sin(PI*t))
      return vec(x+pool*cos(a)+.11*pow(1-t,4),y-h*t,z+.92*pool*sin(a))
    })
  }
  // Centrelines sampled from the two backbones of "DNA Double Helix Model"
  // by vinish.dev (CC BY 4.0), bent into a closed band, remeshed and recolored.
  // https://vinish.dev/free-3d-models/dna-and-molecules
  // https://creativecommons.org/licenses/by/4.0/
  const paths=[[0,7000,1043,6922,2063,6689,3037,6307,3943,5784,4761,5131,5473,4364,6062,3500,6516,2557,6824,1558,6980,523,6980,-523,6824,-1558,6516,-2557,6062,-3500,5473,-4364,4761,-5131,3943,-5784,3037,-6307,2063,-6689,1043,-6922,0,-7000,-1043,-6922,-2063,-6689,-3037,-6307,-3943,-5784,-4761,-5131,-5473,-4364,-6062,-3500,-6516,-2557,-6824,-1558,-6980,-523,-6980,523,-6824,1558,-6516,2557,-6062,3500,-5473,4364,-4761,5131,-3943,5784,-3037,6307,-2063,6689,-1043,6922],[4114,-5663,3224,-6213,2262,-6624,1250,-6888,209,-6997,-836,-6950,-1862,-6748,-2847,-6395,-3768,-5899,-4606,-5272,-5340,-4526,-5955,-3680,-6437,-2751,-6775,-1761,-6962,-732,-6993,314,-6868,1353,-6590,2361,-6164,3317,-5601,4199,-4913,4987,-4114,5663,-3224,6213,-2262,6624,-1250,6888,-209,6997,836,6950,1862,6748,2847,6395,3768,5899,4606,5272,5340,4526,5955,3680,6437,2751,6775,1761,6962,732,6993,-314,6868,-1353,6590,-2361,6164,-3317,5601,-4199,4913,-4987]]
  function runoff(){
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{time,glyphs:{value:glyphs}},
      vertexShader:`
        varying vec2 cell;
        void main(){
          cell=vec2(uv.x,1.-uv.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        ${code}
        varying vec2 cell;
        void main(){
          vec2 pos=cell*vec2(11.,10.);
          float col=floor(pos.x);
          float seed=hash(vec2(col,7.));
          float d=abs(col-5.)/5.;
          float y=cell.y;
          float t=time/6.2831853;
          float len=.85-.44*d+(.23*seed-.155)+.18*sin(seed*46.+time*(2.+floor(seed*3.)));
          float alpha=smoothstep(.05,.21,y)*(1.-smoothstep(len,len+.105,y));
          vec3 fall=stream(pos,11.);
          float tip=smoothstep(len-.12,len,y);
          float dust=fract(t*3.+seed*7.);
          float bead=(1.-smoothstep(.018,.056,abs(y-dust)))*smoothstep(.37,.52,dust)*(1.-smoothstep(.84,1.,dust));
          float trail=.31*exp(-22.*abs(fract(pos.x)-.5))*(1.-smoothstep(.16,.42,y));
          float light=fall.x*(fall.y+.3*tip)*(.61+.39*seed);
          vec3 color=vec3(1.,.04,.083)+vec3(.12,.22,.21)*tip;
          gl_FragColor=vec4(color,clamp((light+trail)*alpha+.75*bead*fall.x,0.,.94));
        }`
    })
    const plane=new T.Mesh(new T.PlaneGeometry(.592,.707),mat)
    plane.position.set(0,-.741,-.52)
    plane.renderOrder=1
    return plane
  }
  function create(){
    const scene=new T.Scene(), rim=new T.Group(),mark=new T.Group()
    const turns=4
    const strands=paths.map((points,index)=>{
      const curve=[]
      for(let j=0;j<turns;j++)for(let i=0;i<points.length;i+=2){
        const a=TAU*(j+i/points.length)/turns
        const r=radius+points[i]*.000015
        curve.push(vec(r*cos(a),r*sin(a),points[i+1]*.000015))
      }
      const guide=new T.CatmullRomCurve3(curve,true,'catmullrom')
      guide.arcLengthDivisions=840
      mesh(rim,new T.TubeGeometry(guide,504,.041,20,true),index===0?chrome:scarlet)
      return guide
    })
    // Batch the forty crossbars and their polished end beads.
    const ball=new T.SphereGeometry(.033,14,10)
    const bar=new T.LatheGeometry([
      [.018,-.5],[.02,-.31],[.015,-.24],[.014,-.06],[.01,-.035],
      [.01,.035],[.014,.06],[.015,.24],[.02,.31],[.018,.5]
    ].map(p=>new T.Vector2(...p)),12)
    const up=vec(0,1)
    const count=turns*10, joints=new T.InstancedMesh(ball,pewter,count*2)
    const bars=new T.InstancedMesh(bar,pewter,count), tmp=new T.Object3D()
    for(let i=0;i<count;i++){
      const [a,b]=strands.map((g,j)=>{
        const p=g.getPoint(i/count)
        tmp.scale.set(1,1,1)
        tmp.position.copy(p);tmp.updateMatrix()
        joints.setMatrixAt(2*i+j,tmp.matrix)
        return p
      })
      const axis=b.clone().sub(a)
      tmp.position.lerpVectors(a,b,.5)
      tmp.scale.y=axis.length()
      tmp.quaternion.setFromUnitVectors(up,axis.normalize())
      tmp.updateMatrix();bars.setMatrixAt(i,tmp.matrix)
    }
    rim.add(joints,bars)
    drop(mark,0,.637,1.258,.378).renderOrder=2
    // Tilt the local X axis toward the camera. The complete turn stays clear of
    // the pendant, even at the steepest angle, without any screen-space mask.
    const bearing=new T.Group(),spindle=new T.Group()
    bearing.rotation.y=-PI/2+.24
    rim.rotation.set(.135,PI/2,0,'YXZ')
    bearing.add(spindle)
    spindle.add(rim)
    scene.add(bearing,mark,runoff())
    const w=637/535*1.1
    const camera=new T.OrthographicCamera(-w,w,1.1,-1.1,.1,12)
    camera.position.z=5
    function pose(angle,turn=0){
      // Independent axes. Drag the pendant about Y and counter-turn the helix
      // about the tilted view axis. The falling code always runs forward.
      const spin=angle+turn
      spindle.rotation.x=-.83*angle-turn-.12
      time.value=angle
      roll.value=angle*2+turn*1.5-.42
      mark.rotation.set(.05,.46+spin,-.054+.048*sin(spin),'ZXY')
    }
    pose(0)
    return {scene,camera,pose}
  }
  return {create}
})()
