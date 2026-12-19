export function HomeDiagram() {
  const nodes = Array.from({length:16},(_,i)=>({
    x:229+(i%4)*19,y:78+Math.floor(i/4)*19,
    alpha:[0.95,0.07,0.04,0.04,0.38,0.82,0.04,0.04,0.16,0.33,0.65,0.04,0.23,0.14,0.35,0.83][i],
  }));
  return <div className="hero-art" aria-hidden="true">
    <svg viewBox="0 0 440 250" role="presentation">
      <defs>
        <pattern id="net-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.8" fill="#93e9c1" opacity=".26"/></pattern>
        <linearGradient id="net-line"><stop stopColor="#55e6a2" stopOpacity=".18"/><stop offset="1" stopColor="#a7ffcf"/></linearGradient>
        <radialGradient id="net-glow"><stop stopColor="#30b77c" stopOpacity=".36"/><stop offset="1" stopColor="#30b77c" stopOpacity="0"/></radialGradient>
      </defs>
      <ellipse cx="271" cy="125" rx="145" ry="110" fill="url(#net-glow)"/>
      <rect width="440" height="250" fill="url(#net-grid)" className="diagram-grid"/>
      <g className="hero-wires" fill="none">
        {[0,1,2,3].map((i)=><path key={i} d={`M110 ${71+i*35} C165 ${71+i*35} 163 ${96+i*18} 203 ${96+i*18}`} stroke="url(#net-line)" strokeWidth={i===2?2:1} opacity={i===2?1:.48}/>)}
        {[0,1,2].map((i)=><path key={i} d={`M327 ${99+i*23} C352 ${99+i*23} 349 ${85+i*39} 376 ${85+i*39}`} stroke="url(#net-line)" opacity={i===1?1:.55}/>)}
        <path className="pulse-wire" d="M110 141 C165 141 163 132 203 132" stroke="#b3ffda" strokeDasharray="5 87" strokeWidth="2"/>
      </g>
      {[0,1,2,3].map((i)=><g key={i}><rect x="65" y={60+i*35} width="45" height="22" rx="5" fill="#142c24" stroke="#428368"/><text x="87" y={75+i*35} textAnchor="middle" fill="#b8edce" fontSize="10" fontFamily="monospace">x{i+1}</text></g>)}
      <rect x="203" y="54" width="124" height="124" rx="14" fill="#101f1b" stroke="#479471"/>
      {nodes.map((node,i)=><rect key={i} x={node.x} y={node.y} width="15" height="15" rx="3" fill="#78f4b7" fillOpacity={node.alpha}/>)}
      <text x="265" y="169" textAnchor="middle" fill="#a4eac2" fontSize="9" fontFamily="monospace">Q × Kᵀ</text>
      {[0,1,2].map((i)=><g key={i}><circle cx="384" cy={85+i*39} r={i===1?7:4.5} fill={i===1?"#99ffca":"#4a8b71"}/><circle cx="384" cy={85+i*39} r={i===1?13:9} fill="none" stroke="#74d8a5" opacity=".27"/></g>)}
      <path d="M65 208h319" stroke="#91e8c0" opacity=".24" strokeDasharray="2 7"/>
      <text x="65" y="229" fill="#9ed5b9" fontSize="10" fontFamily="monospace">X</text>
      <text x="384" y="229" fill="#9ed5b9" textAnchor="end" fontSize="10" fontFamily="monospace">Y</text>
    </svg>
  </div>;
}
