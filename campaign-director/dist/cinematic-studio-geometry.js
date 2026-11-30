import {bounded,changeLayerAnchor} from './cinematic-direction-model.js?v=directorcinematic02';
export const pointerPoint=(event,bounds)=>({x:(event.clientX-bounds.left)/bounds.width,y:(event.clientY-bounds.top)/bounds.height});
export const wrapDegrees=value=>((value+180)%360+360)%360-180;
const vector=(point,origin,bounds)=>({x:(point.x-origin.x)*bounds.width,y:(point.y-origin.y)*bounds.height});
const length=v=>Math.hypot(v.x,v.y);
export function gestureLayer(before,kind,start,point,bounds,mediaAspect){
 const next=structuredClone(before),delta={x:point.x-start.x,y:point.y-start.y};
 if(kind==='move'){next.x=bounded(before.x+delta.x,0,1);next.y=bounded(before.y+delta.y,0,1);}
 const a=vector(start,before,bounds),b=vector(point,before,bounds);
 if(kind==='scale'&&length(a)>1)next.scale=bounded(before.scale*length(b)/length(a),.001,3);
 if(kind==='rotate')next.rotation=wrapDegrees((before.rotation??0)+(Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x))*180/Math.PI);
 if(kind==='anchor'){
  const radians=(before.rotation??0)*Math.PI/180,w=before.scale*bounds.width,h=w/mediaAspect,anchor=before.anchor??{x:.5,y:.5};
  const dx=delta.x*bounds.width,dy=delta.y*bounds.height;
  return changeLayerAnchor(before,{x:bounded(anchor.x+(dx*Math.cos(radians)+dy*Math.sin(radians))/w,0,1),y:bounded(anchor.y+(-dx*Math.sin(radians)+dy*Math.cos(radians))/h,0,1)},bounds.width/bounds.height,mediaAspect);
 }
 return next;
}
export function gestureLight(before,kind,start,point,bounds){
 const next=structuredClone(before);if(before.kind==='global')return next;
 if(kind==='move'){next.x=bounded(before.x+point.x-start.x,0,1);next.y=bounded(before.y+point.y-start.y,0,1);}
 const a=vector(start,before,bounds),b=vector(point,before,bounds);
 if(kind==='radius'&&length(a)>1)next.radius=bounded(before.radius*length(b)/length(a),.05,.8);
 if(kind==='rotate'&&before.kind==='beam')next.rotation=wrapDegrees((before.rotation??0)+(Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x))*180/Math.PI);
 return next;
}
export function restoreSpatial(target,value){for(const key of Object.keys(target))delete target[key];Object.assign(target,structuredClone(value));}
