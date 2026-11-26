import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import provinces from '../public/data/river-provinces.json';
import river from '../public/data/yellow-river.json';

export function RiverMap({places,selected,onSelect}) {
  const container=useRef(null),map=useRef(null),markers=useRef([]),select=useRef(onSelect);
  select.current=onSelect;
  useEffect(()=>{
    const m=L.map(container.current,{scrollWheelZoom:false,dragging:!L.Browser.mobile,attributionControl:false,zoomSnap:.1,minZoom:3,maxZoom:9});
    map.current=m;
    L.geoJSON(provinces,{style:{color:'#bac7b2',weight:1,fillColor:'#e3e9da',fillOpacity:.6},onEachFeature:(f,l)=>l.bindTooltip(f.properties.name,{direction:'center',className:'province-label'})}).addTo(m);
    L.geoJSON(river,{style:{color:'#8caa67',weight:3,opacity:.9}}).addTo(m);
    m.fitBounds([[32.6,96],[41.7,120.5]],{padding:[22,18]});
    const observer=new ResizeObserver(()=>{m.invalidateSize();m.fitBounds([[32.6,96],[41.7,120.5]],{padding:[22,18],animate:false});});observer.observe(container.current);
    return()=>{observer.disconnect();m.remove();map.current=null;};
  },[]);
  useEffect(()=>{
    const m=map.current;
    markers.current.forEach(marker=>marker.remove());
    markers.current=places.map(place=>{
      const marker=L.circleMarker([place.latitude,place.longitude],{radius:place.id===selected?10:6,color:'#f6f7f4',weight:3,fillColor:place.id===selected?'#365c24':'#739450',fillOpacity:1}).addTo(m).bindTooltip(place.name,{permanent:true,direction:'top',offset:[0,-7],className:`region-label ${place.id===selected?'selected':''}`}).on('click',()=>select.current(place));
      const node=marker.getElement();node.setAttribute('tabindex','0');node.setAttribute('role','button');node.setAttribute('aria-label',`在地图上选择${place.name}`);node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select.current(place);}});
      return marker;
    });
  },[places,selected]);
  return <div className="river-map" ref={container} aria-label="黄河与六地故事地图"/>;
}
