// Derive labels from saved values rather than storing a second preset state.
export function samePreset(actual, expected){
 if(typeof expected==='number')return typeof actual==='number'&&Math.abs(actual-expected)<1e-10;
 if(expected===null||typeof expected!=='object')return actual===expected;
 if(Array.isArray(expected))return Array.isArray(actual)&&actual.length===expected.length&&expected.every((v,i)=>samePreset(actual[i],v));
 if(!actual||typeof actual!=='object')return false;
 const keys=Object.keys(expected).filter(k=>k!=='id');
 return Object.keys(actual).filter(k=>k!=='id').length===keys.length&&keys.every(k=>samePreset(actual[k],expected[k]));
}
export function matchingPreset(value,names,make){return Object.keys(names).find(name=>samePreset(value,make(name)))??'';}
export const cameraPresetShape=camera=>({from:camera?.from,to:camera?.to,easing:camera?.easing,path:camera?.path??[]});
