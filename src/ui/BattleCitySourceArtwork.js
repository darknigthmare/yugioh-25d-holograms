import * as T from 'three';

// User-authorized acquisition and publication, 2027-01-01. Original bytes,
// full-image UVs, no painted additions, crop, mirror or color filter.
export const BATTLE_CITY_SOURCE_ARTWORK=Object.freeze({
 tablet:Object.freeze({assetPath:'/places/battle-city/Tablet-of-Lost-Memories.jpg',
  sourceUrl:'https://img.yugipedia.com/0/09/Tablet-of-Lost-Memories.jpg',width:640,height:1099,bytes:207476,
  sha256:'69806b7ba3bd5136973b282424d8dfa4392a99af32b44c94bdda222f3b651262'}),
 oceanWorld:Object.freeze({assetPath:'/places/battle-city/Oceanworldsign.png',
  sourceUrl:'https://img.yugipedia.com/6/61/Oceanworldsign.png',width:708,height:531,bytes:666812,
  sha256:'079c4ca68aa95681d978f82e74bfb2afd81fec24ad148e4235fc6dc3a6c5bb03'})
});

export function createBattleCitySourceArtwork(id,width){
 const source=BATTLE_CITY_SOURCE_ARTWORK[id];
 const texture=globalThis.document?new T.TextureLoader().load(source.assetPath):new T.Texture();
 texture.name=source.assetPath;texture.colorSpace=T.SRGBColorSpace;
 texture.userData={...source,sourceBytesPreserved:true};
 const mesh=new T.Mesh(new T.PlaneGeometry(width,width*source.height/source.width),
  new T.MeshBasicMaterial({map:texture,color:0xffffff,toneMapped:false}));
 mesh.name=id==='tablet'?'Musée · relief original de la tablette':'Ocean World · enseigne originale';
 mesh.userData={sourceArtwork:id,...source,sourceBytesPreserved:true,fullImage:true};
 return mesh;
}
