// Public availability only: no question text, answer keys, admin identity or internal paths.
// Bootstrap from the published catalogue; live admin uploads override it.
const baseline = Object.freeze({
 bibinagar:'ANATOMY BIOCHEMISTRY CFM DERMATOLOGY ENT FMT MEDICINE MICROBIOLOGY OBG OPHTHAL ORTHOPAEDICS PATHOLOGY PEDIATRICS PHARMACOLOGY PHYSIOLOGY PSYCHIATRY SURGERY',
 delhi:'ANATOMY BIOCHEMISTRY PHYSIOLOGY',
 deoghar:'ANAESTHESIA ANATOMY BIOCHEMISTRY CFM DERMATOLOGY ENT FMT MEDICINE MICROBIOLOGY MICROBIOLOGY_ED8 MICROBIOLOGY_STANDARD OBG OPHTHAL ORTHOPAEDICS PATHOLOGY PATHOLOGY_ED8 PATHOLOGY_STANDARD PEDIATRICS PHARMACOLOGY PHYSIOLOGY PSYCHIATRY SURGERY RADIOLOGY',
 kalyani:'ANAESTHESIA ANATOMY BIOCHEMISTRY CFM ENT FMT MEDICINE MICROBIOLOGY OBG OPHTHAL ORTHOPAEDICS PATHOLOGY PEDIATRICS PHARMACOLOGY PHYSIOLOGY SURGERY',
 patna:'ANATOMY BIOCHEMISTRY FMT MICROBIOLOGY PATHOLOGY PHARMACOLOGY PHYSIOLOGY',
 raebareli:'MICROBIOLOGY PATHOLOGY PHARMACOLOGY'
});
const aliases = Object.freeze({PHYSIO:'PHYSIOLOGY',ANAT:'ANATOMY',BIOCHEM:'BIOCHEMISTRY',PATHO:'PATHOLOGY',PHARMA:'PHARMACOLOGY',MICRO:'MICROBIOLOGY',FORENSIC:'FMT',PSM:'CFM',OPHTHALMOLOGY:'OPHTHAL',PSYCH:'PSYCHIATRY',ORTHO:'ORTHOPAEDICS',MED:'MEDICINE',SURG:'SURGERY',PAEDIATRICS:'PEDIATRICS',PEDS:'PEDIATRICS',DERMA:'DERMATOLOGY',ANESTHESIA:'ANAESTHESIA',RADIO:'RADIOLOGY'});
export function canonicalBankKey(value,version='') {
 let key=String(value??'').trim().toUpperCase().replace(/-/g,'_');
 let match=key.match(/^(ED\d+)_(.+)$/); if(match)key=match[2]+'_'+match[1];
 const suffix=key.match(/_(ED\d+|STANDARD)$/);
 if(suffix){key=key.slice(0,-suffix[0].length);if(!version)version=suffix[1];}
 key=Object.hasOwn(aliases,key)?aliases[key]:key;
 version=String(version??'').toUpperCase();
 return key+(/^ED\d+$/.test(version)?'_'+version:'');
}
export function isBankLive(college, subject, version='', published={}, metadata={}) {
 const c=String(college??'').toLowerCase(), k=canonicalBankKey(subject,version);
 const candidates=(group)=>Object.entries(group?.[c]??{}).filter(([name])=>canonicalBankKey(name)===k).map(([,value])=>value);
 const meta=candidates(metadata).filter(v=>v&&Number.isFinite(v.totalQuestions));
 if(meta.length)return meta.some(v=>v.totalQuestions>0);
 const flags=candidates(published).filter(v=>typeof v==='boolean');
 if(flags.length)return flags.some(Boolean);
 return (Object.hasOwn(baseline,c)?baseline[c].split(' '):[]).some(name=>canonicalBankKey(name)===k);
}
export function availableVersions(college,subject,versions,published={},metadata={}) {
 return versions.filter(version=>isBankLive(college,subject,version,published,metadata));
}
