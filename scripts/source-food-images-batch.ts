/** CONTENT_NIGHT Task 6 — source CC/PD Commons images for the 30 remaining food
 * pages. Verifies commercial-use licence + real upload.wikimedia URL via the API.
 * Prints ready-to-paste FoodImage entries. npx tsx scripts/source-food-images-batch.ts */
interface T { slug: string; queries: string[] }
const TARGETS: T[] = [
  { slug: "apple", queries: ["red apple fruit single","apple fruit isolated"] },
  { slug: "avocado", queries: ["avocado fruit halved","Persea americana fruit"] },
  { slug: "barley", queries: ["barley grains Hordeum","pearl barley grains"] },
  { slug: "broccoli", queries: ["broccoli head vegetable","Brassica oleracea broccoli"] },
  { slug: "cauliflower", queries: ["cauliflower head white","Brassica oleracea cauliflower"] },
  { slug: "chana", queries: ["chickpeas kabuli chana","Cicer arietinum chickpeas dried"] },
  { slug: "coconut", queries: ["coconut halved white","Cocos nucifera fruit"] },
  { slug: "cucumber", queries: ["cucumber slices fresh","Cucumis sativus cucumber"] },
  { slug: "curd", queries: ["plain yogurt bowl dahi","curd yogurt bowl"] },
  { slug: "flaxseed", queries: ["flax seeds brown Linum","flaxseed pile"] },
  { slug: "garlic", queries: ["garlic bulb cloves","Allium sativum garlic"] },
  { slug: "grapes", queries: ["green grapes bunch","Vitis vinifera grapes"] },
  { slug: "kiwi", queries: ["kiwifruit halved green","Actinidia kiwi fruit"] },
  { slug: "lemon", queries: ["lemon fruit yellow single","Citrus limon lemon"] },
  { slug: "milk", queries: ["glass of milk","milk glass white"] },
  { slug: "mushroom", queries: ["button mushrooms Agaricus","white mushrooms fresh"] },
  { slug: "oats", queries: ["rolled oats flakes","oat flakes bowl"] },
  { slug: "onion", queries: ["red onion bulb","onion Allium cepa"] },
  { slug: "orange", queries: ["orange fruit halved","Citrus sinensis orange"] },
  { slug: "paneer", queries: ["paneer Indian cheese cubes","paneer cottage cheese block"] },
  { slug: "papaya", queries: ["papaya fruit halved seeds","Carica papaya fruit"] },
  { slug: "pear", queries: ["pear fruit green single","Pyrus pear fruit"] },
  { slug: "pineapple", queries: ["pineapple fruit whole","Ananas comosus pineapple"] },
  { slug: "pumpkin", queries: ["pumpkin whole orange","Cucurbita pumpkin"] },
  { slug: "pumpkin-seeds", queries: ["pumpkin seeds green pepitas","pumpkin seeds pile"] },
  { slug: "rajma", queries: ["red kidney beans dried rajma","kidney beans Phaseolus"] },
  { slug: "soybean", queries: ["soybeans dried yellow","Glycine max soybeans"] },
  { slug: "sweet-potato", queries: ["sweet potato tuber","Ipomoea batatas sweet potato"] },
  { slug: "walnuts", queries: ["walnuts shelled halves","Juglans walnut kernels"] },
  { slug: "watermelon", queries: ["watermelon slice red","Citrullus watermelon fruit"] },
];
const ALLOWED = /^(CC BY|CC BY-SA|CC0|Public domain|CC-BY)/i;
const DEED: Record<string,string> = {"CC BY 4.0":"https://creativecommons.org/licenses/by/4.0","CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0","CC BY 3.0":"https://creativecommons.org/licenses/by/3.0","CC BY-SA 3.0":"https://creativecommons.org/licenses/by-sa/3.0","CC BY 2.0":"https://creativecommons.org/licenses/by/2.0","CC BY-SA 2.0":"https://creativecommons.org/licenses/by-sa/2.0","CC BY 2.5":"https://creativecommons.org/licenses/by/2.5","CC BY-SA 2.5":"https://creativecommons.org/licenses/by-sa/2.5","CC0":"https://creativecommons.org/publicdomain/zero/1.0/","Public domain":"https://creativecommons.org/publicdomain/mark/1.0/"};
const strip=(s:string)=>s.replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&[a-z]+;/gi," ").replace(/\s+/g," ").trim();
function deedFor(l:string,u?:string){const k=Object.keys(DEED).find(k=>l.toLowerCase().startsWith(k.toLowerCase()));if(k)return DEED[k];if(u&&/^https:\/\//.test(u))return u;return DEED["Public domain"];}
interface ExtMeta { value?: string }
interface ImageInfo { url:string; mime:string; extmetadata?:Record<string,ExtMeta> }
interface ImagePage { title:string; imageinfo?:ImageInfo[] }
async function search(query:string){
  const api="https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch="+encodeURIComponent(`filetype:bitmap ${query}`)+"&prop=imageinfo&iiprop=url|extmetadata|mime";
  let data:unknown=null;
  for(let att=0;att<3;att++){
    const res=await fetch(api,{headers:{"User-Agent":"ReadMyReport/1.0 (food image sourcing)"}});
    if(res.ok){ data=await res.json(); break; }
    await new Promise(r=>setTimeout(r,1500));
  }
  if(!data)return null;
  const pages=(data as {query?:{pages?:Record<string,ImagePage>}})?.query?.pages??{};
  for(const p of Object.values(pages)){
    const ii=p.imageinfo?.[0]; if(!ii)continue;
    if(!/^image\/(jpeg|png)$/.test(ii.mime))continue;
    const em=ii.extmetadata??{}; const lic=(em.LicenseShortName?.value??"").trim();
    if(!ALLOWED.test(lic))continue;
    const src=ii.url.split("?")[0];
    if(!/^https:\/\/upload\.wikimedia\.org\//.test(src))continue;
    const artist=strip(em.Artist?.value??"").slice(0,70)||"Wikimedia Commons contributor";
    return {src,credit:`${artist} (Wikimedia Commons)`,licenceName:lic,licenceUrl:deedFor(lic,em.LicenseUrl?.value),sourceUrl:p.title.replace(/^File:/,"https://commons.wikimedia.org/wiki/File:").replace(/ /g,"_")};
  }
  return null;
}
async function main(){
  const only=(process.env.ONLY||"").split(",").filter(Boolean);
  for(const t of (only.length?TARGETS.filter(x=>only.includes(x.slug)):TARGETS)){
    let f=null;
    for(const q of t.queries){ f=await search(q); await new Promise(r=>setTimeout(r,400)); if(f)break; }
    await new Promise(r=>setTimeout(r,1200));
    if(!f){ console.log(`  // ${t.slug}: NO valid-licence file`); continue; }
    console.log(JSON.stringify({slug:t.slug,...f}));
  }
}
main();

export {}; // module scope — keeps TARGETS out of the global script namespace (tsc)
