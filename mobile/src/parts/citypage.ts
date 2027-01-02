import { LAGOS } from "@/lib/lagos";

const LIB = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl";
/** OpenFreeMap needs no key and has no limit. If it goes, this is the one line to change. */
const STYLE = "https://tiles.openfreemap.org/styles/positron";

/** The page the map runs in: MapLibre, in our colours. It's told what to show, and says what was pressed. */
export const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="${LIB}.css" integrity="sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK" crossorigin="anonymous">
<style>
html,body,#map{margin:0;height:100%;background:#e9edf6;overflow:hidden;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.pin{width:46px;height:46px;padding:0;border:0;background:none;cursor:pointer}
.pin i{display:block;position:relative;box-sizing:border-box;width:46px;height:46px;border-radius:50%;border:3px solid #fff;background:#eef2ff center/76% no-repeat;box-shadow:0 5px 14px -3px rgba(11,18,48,.45);transition:transform .22s cubic-bezier(.2,.9,.3,1.3);transform:scale(var(--z,1))}
.pin.free i{border-color:#2f54eb}
.pin.on{z-index:5}.pin.on i{transform:scale(1.34);border-color:#2f54eb;background-color:#fff}
.pin b{display:none;position:absolute;top:58px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:4px 10px;border-radius:99px;background:#fff;color:#0b1230;font:600 12px system-ui,sans-serif;box-shadow:0 4px 12px -4px rgba(11,18,48,.4)}
.pin.on b{display:block}
.you{width:24px;height:24px;box-sizing:border-box;border-radius:50%;border:5px solid #fff;background:#0b1230;box-shadow:0 0 0 9px rgba(47,84,235,.18),0 4px 12px rgba(11,18,48,.4)}
@media (prefers-reduced-motion:reduce){.pin i{transition:none}}
</style></head><body><div id="map"></div>
<script src="${LIB}.js" integrity="sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF" crossorigin="anonymous"></script>
<script>
const tell=m=>{const s=JSON.stringify(m);window.ReactNativeWebView?window.ReactNativeWebView.postMessage(s):parent.postMessage(s,"*")};
if(!window.maplibregl)tell({type:"failed"});else{
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
const map=new maplibregl.Map({container:"map",style:"${STYLE}",center:[3.3935,6.5192],zoom:13.6,pitch:50,bearing:-14,minZoom:8.6,maxZoom:18.5,maxBounds:[[${LAGOS.from}],[${LAGOS.to}]],attributionControl:false,fadeDuration:still?0:200});
map.touchPitch.disable();
const set=(id,k,v)=>{try{map.setPaintProperty(id,k,v)}catch{}};
map.on("style.load",()=>{
  for(const l of map.getStyle().layers){
    const s=l["source-layer"],id=l.id;
    if(l.type==="background")set(id,"background-color","#eef1f8");
    else if(s==="water")set(id,"fill-color","#b4c8f5");
    else if(s==="waterway"&&l.type==="line")set(id,"line-color","#b4c8f5");
    else if(s==="park"||s==="landcover"||s==="landuse")set(id,"fill-color","#e4e9f3");
    else if(s==="building")map.setLayoutProperty(id,"visibility","none");
    else if(s==="transportation"&&l.type==="line"&&id.startsWith("highway_")){
      const big=id.includes("motorway"),mid=id.includes("major");
      set(id,"line-color",id.includes("casing")?"#c3cee6":big?"#9db3f3":mid?"#fff":"#fff");
    }
    else if(l.type==="symbol"){set(id,"text-color","#45507a");set(id,"text-halo-color","#fff")}
  }
  const first=map.getStyle().layers.find(l=>l.type==="symbol");
  map.addLayer({id:"blocks",source:"openmaptiles","source-layer":"building",type:"fill-extrusion",minzoom:14,paint:{"fill-extrusion-color":["interpolate",["linear"],["coalesce",["get","render_height"],5],0,"#fbfcff",30,"#d5def6"],"fill-extrusion-height":["interpolate",["linear"],["zoom"],14,0,15.2,["coalesce",["get","render_height"],5]],"fill-extrusion-base":["coalesce",["get","render_min_height"],0],"fill-extrusion-opacity":.92}},first&&first.id);
  map.addSource("way",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
  map.addLayer({id:"way-under",type:"line",source:"way",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#fff","line-width":8}});
  map.addLayer({id:"way",type:"line",source:"way",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#2f54eb","line-width":4,"line-dasharray":[.1,2]}});
  tell({type:"ready"});
});
// Smaller pins from far away, so a full city still reads.
const fit=()=>document.documentElement.style.setProperty("--z",Math.max(.56,Math.min(1,.56+(map.getZoom()-10)*.13)));
map.on("zoom",fit);fit();
// So the app can put the keyboard away.
for(const e of["touchstart","mousedown"])map.getCanvasContainer().addEventListener(e,()=>tell({type:"touch"}),{passive:true});
const pins=new Map();let you;
const arc=(a,b)=>{const n=40,dx=b[0]-a[0],dy=b[1]-a[1];return Array.from({length:n+1},(_,i)=>{const t=i/n,h=Math.sin(t*Math.PI)*.14;return[a[0]+dx*t-dy*h,a[1]+dy*t+dx*h]})};
const DO={
  show(m){
    const keep=new Set(m.pins.map(p=>p.id));
    for(const[id,p]of pins)if(!keep.has(id)){p.mark.remove();pins.delete(id)}
    for(const p of m.pins){
      let it=pins.get(p.id);
      if(!it){
        const el=document.createElement("button");el.className="pin";
        const face=document.createElement("i"),name=document.createElement("b");
        face.style.backgroundImage="url("+m.art[p.art]+")";el.append(face,name);
        el.onclick=e=>{e.stopPropagation();tell({type:"pin",id:p.id})};
        it={el,name,mark:new maplibregl.Marker({element:el}).setLngLat(p.at).addTo(map)};pins.set(p.id,it);
      }
      it.el.classList.toggle("free",!!p.free);it.el.classList.toggle("on",!!p.on);it.el.setAttribute("aria-label",p.label);it.name.textContent=p.name;
    }
    if(!you){const el=document.createElement("div");el.className="you";you=new maplibregl.Marker({element:el}).setLngLat(m.you).addTo(map)}
    you.setLngLat(m.you);
    map.getSource("way").setData({type:"Feature",properties:{},geometry:{type:"LineString",coordinates:m.to?arc(m.you,m.to):[]}});
  },
  go(m){map.stop();map[still||m.now?"jumpTo":"flyTo"]({center:m.at,zoom:m.zoom,padding:m.pad,duration:900,essential:false})},
  both(m){const b=new maplibregl.LngLatBounds(m.a,m.a).extend(m.b);map.stop();
    // What go() left behind is added to this, so only ask for the difference. And always leave room for the two of them.
    const was=map.getPadding(),box=map.getContainer(),pad={};
    for(const[p,q,size]of[["top","bottom",box.clientHeight],["left","right",box.clientWidth]]){const k=Math.min(1,Math.max(0,size-130)/(m.pad[p]+m.pad[q]||1));for(const e of[p,q])pad[e]=m.pad[e]*k-was[e]}
    map.fitBounds(b,{padding:pad,maxZoom:15.6,pitch:50,bearing:-14,duration:still?0:900})}
};
const hear=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(Object.hasOwn(DO,m.type))DO[m.type](m)};
window.addEventListener("message",hear);document.addEventListener("message",hear);
}
</script></body></html>`;
