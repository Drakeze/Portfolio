// Minimal placeholder banner, matching TranslatorBanner's href/bare contract.
// Anthony's doing the visual design pass on the Todo List webapp itself —
// this just wires the project into the grid; restyle freely.
export default function TodoBanner({ onClick, href, bare }) {
  const W = href ? 'a' : 'div';
  return (
    <W href={href} onClick={onClick}
      target={href ? '_blank' : undefined}
      rel={href ? 'noopener noreferrer' : undefined}
      style={bare
        ? {display:'flex',alignItems:'center',gap:'14px',padding:'1rem 1.25rem',width:'100%',cursor:href?'pointer':'default',textDecoration:'none'}
        : {display:'flex',alignItems:'center',gap:'14px',padding:'1rem 1.25rem',background:'var(--color-background-primary)',border:'.5px solid var(--color-border-tertiary)',borderLeft:'3px solid var(--banner-lime)',borderRadius:'12px',cursor:href?'pointer':'default',textDecoration:'none',transition:'border-left-color .2s'}}
      onMouseEnter={bare ? undefined : e=>e.currentTarget.style.borderLeftColor='#40C057'}
      onMouseLeave={bare ? undefined : e=>e.currentTarget.style.borderLeftColor='var(--banner-lime)'}>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:'20px',fontWeight:500,color:'var(--color-text-primary)',lineHeight:1,marginBottom:'4px'}}>TODO<span style={{color:'var(--banner-lime)'}}>LIST</span></div>
        <div style={{fontSize:'10px',letterSpacing:'2px',textTransform:'uppercase',color:'var(--banner-lime)',fontFamily:'monospace',marginBottom:'10px'}}>Coming soon</div>
        <div style={{fontSize:'12px',color:'var(--color-text-secondary)',lineHeight:1.4}}>Real C++ running in your browser</div>
      </div>
    </W>
  );
}
