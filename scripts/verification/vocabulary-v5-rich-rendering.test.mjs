import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const read = path => readFile(path, "utf8");
async function compile(sourcePath, resolve) {
  const source = await read(sourcePath);
  const code = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
  }}).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => resolve(name),
  });
  return module.exports;
}
const exampleTurnsModule = await compile("lib/exampleTurns.ts", () => { throw Error("pure helper must not import"); });
const mistakeMarkModule = await compile("lib/vocabularyMistakeMark.ts", () => { throw Error("pure helper must not import"); });
const classifierNoteModule = await compile("lib/classifierNote.ts", () => { throw Error("pure helper must not import"); });
async function getRendering() {
  const parser = await compile("lib/vocabularyRichTextBlocks.ts", () => { throw Error("pure parser must not import"); });
  const components = await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichText.tsx", name => {
    if (name === "@/lib/vocabularyRichTextBlocks") return parser;
    if (name.endsWith("VocabularyRichSupport.module.css")) return { default: new Proxy({}, { get: (_, key) => String(key) }) };
    return require(name);
  });
  return { parser: parser.parseVocabularyRichTextBlocks, RichText: components.default, Inline: components.VocabularyRichInline };
}

test("accepted 知道 VI and EN usage preserve independent headings, bullets, pinyin and translations in rendered HTML", async () => {
  const React = require("react");
  const { parser, RichText } = await getRendering();
  const vi = "**1. Biết một sự việc hoặc thông tin**\n\nDùng khi đã biết một chuyện.\n\n- **我早就知道这件事了。**  \n  *Wǒ zǎo jiù zhīdào zhè jiàn shì le.*  \n  Tôi biết chuyện này từ lâu rồi.\n- **她知道会议的具体时间。**  \n  *Tā zhīdào huìyì de jùtǐ shíjiān.*  \n  Cô ấy biết thời gian cụ thể của cuộc họp.\n\n**2. Biết câu trả lời cho một câu hỏi**\n\nSau 知道 có thể là mệnh đề chứa từ nghi vấn.";
  const en = "**1. Know a fact or piece of information**\n\nUse 知道 when someone knows a fact.\n\n- **我早就知道这件事了。**  \n  *Wǒ zǎo jiù zhīdào zhè jiàn shì le.*  \n  I’ve known about this for a long time.";
  for (const source of [vi,en]) {
    const blocks=parser(source);
    assert.deepEqual(Array.from(blocks, x => x.kind), source===vi
      ? ["heading","paragraph","list","heading","paragraph"]
      : ["heading","paragraph","list"]);
    const html=renderToStaticMarkup(React.createElement(RichText,{text:source}));
    assert.equal((html.match(/<h5/g)??[]).length,source===vi?2:1);
    assert.equal((html.match(/<li/g)??[]).length,source===vi?2:1);
    assert.match(html, /<strong>我早就知道这件事了。<\/strong>/);
    assert.match(html, /<em>Wǒ zǎo jiù zhīdào zhè jiàn shì le.<\/em>/);
    assert.match(html, /<br\/>/);
    assert.doesNotMatch(html, /<p[^>]*>[^<]*\*\*1\./);
  }
});

test("accepted ZH/VI/EN 谁知道 tables render semantic row/column identity without losing long localized cells", async () => {
  const React=require("react");
  const { RichText }=await getRendering();
  const samples=[
    "**“谁知道”**有两种常见用法。\n\n| 用法 | 例句 |\n|---|---|\n| 表示意外，相当于“没想到” | 谁知道，刚出门就下雨了！ |",
    '**“谁知道”** có hai cách dùng thường gặp:\n\n| Cách dùng | Chữ Hán | Pinyin | Diễn đạt tiếng Việt |\n|---|---|---|---|\n| Diễn tả điều xảy ra ngoài dự đoán, gần nghĩa “ai ngờ”. | 谁知道，刚出门就下雨了！ | Shéi zhīdào, gāng chūmén jiù xià yǔ le! | Ai ngờ vừa ra khỏi nhà thì trời đổ mưa! |',
    '**“谁知道”** has two common uses:\n\n| Use | Chinese | Pinyin | English rendering |\n|---|---|---|---|\n| Expresses an unexpected turn of events | 谁知道，刚出门就下雨了！ | Shéi zhīdào, gāng chūmén jiù xià yǔ le! | Who would have thought? |'
  ];
  for(const text of samples){
    const html=renderToStaticMarkup(React.createElement(RichText,{text}));
    assert.match(html, /<table/);
    assert.match(html, /<thead><tr>/);
    assert.match(html, /<tbody><tr>/);
    assert.match(html, /谁知道，刚出门就下雨了！/);
    assert.doesNotMatch(html, /<p[^>]*>\|---/);
  }
});
test("legacy 懂 prose is unchanged; unknown markup is shown as text, never executed or stripped", async () => {
  const React=require("react");
  const { parser, RichText, Inline }=await getRendering();
  const plain="Hiểu nội dung một câu nói, một sự việc hoặc một kỹ năng.";
  assert.equal(parser(plain).length,1);
  assert.equal(parser(plain)[0].kind,"paragraph");
  const html=renderToStaticMarkup(React.createElement(RichText,{text:plain}));
  assert.match(html, /Hiểu nội dung một câu nói, một sự việc hoặc một kỹ năng/);
  assert.equal((html.match(/<li/g)??[]).length,0);
  const adversarial="<script>alert(1)</script> **biết** *zhīdào*";
  const safe=renderToStaticMarkup(React.createElement(Inline,{text:adversarial}));
  assert.match(safe, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(safe, /<strong>biết<\/strong>/);
  assert.match(safe, /<em>zhīdào<\/em>/);
});

test("Vocabulary notes and comparisons use one safe renderer without losing public or Draft parity",async()=>{
  const rich=await read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx");
  const preview=await read("app/preview/vocabulary/VocabularyDraftPreviewBridge.tsx");
  assert.match(rich,/VocabularyRichText text=\{text\}/);
  assert.match(rich,/VocabularyRichInline text=\{text\}/);
  assert.match(rich,/distinction\.comparisonRows\.map/);
  assert.match(rich,/distinction\.contextExamples\.reduce/);
  assert.match(rich,/distinction\.closingNote/);
  assert.match(preview,/YUNCHINESE_VOCABULARY_V5_RICH_RENDERING_V1/);
});

test("new authored Vocabulary v5 comparison rows are visible by default, while legacy 懂 disclosure stays unchanged", async () => {
  const rich = await read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx");
  assert.match(rich,/const hasExtendedComparison = distinction\.comparisonRows\.length > 0/);
  assert.equal((rich.match(/v5StructuredComparison/g)??[]).length,1);
  assert.equal((rich.match(/<details key=\{distinction\.publicId\} className=\{styles\.structuredDistinction\}>/g)??[]).length,1);
  const visible=rich.indexOf("v5StructuredComparison");
  const fallback=rich.indexOf("<details key={distinction.publicId} className={styles.structuredDistinction}>",visible+1);
  assert.ok(visible>0&&fallback>visible);
});


test("every structured v5 pair uses one shared table geometry for row dimensions and paired examples",async()=>{
  const rich=await read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx");
  const style=await read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.module.css");
  assert.match(rich,/const hasRows = distinction\.comparisonRows\.length > 0/);
  assert.match(rich,/const hasExamples = contrast\.length > 0 \|\| distinction\.contextExamples\.length > 0/);
  assert.match(rich,/distinction\.comparisonRows\.map\(\(row\) =>/);
  assert.match(rich,/contrast\.map\(\(example, index\) =>/);
  assert.match(rich,/data-comparison-contrast-examples="true"/);
  assert.doesNotMatch(rich,/zhContrastsInRows/);
  assert.match(rich,/!zh && translation/);
  assert.match(style,/grid-template-columns: minmax\(90px, 0\.8fr\) repeat\(2, minmax\(0, 1\.8fr\)\)/);
  assert.match(style,/@container \(max-width: 620px\)/);
  assert.match(style,/\.v5StructuredComparison \.distinctionIntro/);
  assert.match(style,/var\(--brand-brown, #7b603b\)/);
  const legacy=rich.slice(rich.indexOf("const structured = Boolean(distinction.sourceUseWhen && distinction.targetUseWhen)"));
  assert.match(legacy,/distinctionCompareGridSynced/);
});

test("different vocabulary pairs, counts and ZH/VI/EN locales render paired examples without per-pair layouts",async()=>{
  const React=require("react");
  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      // TypeScript transpiles the default CSS import with __importDefault.
      // Mark this stub as an ES module so style class names are not lost.
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="./VocabularyRichText")
      return {__esModule:true,default:({text})=>React.createElement("span",null,text),
        VocabularyRichInline:({text})=>React.createElement("span",null,text)};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const empty={publicId:"ri",usage:null,usageNote:"",fullExplanation:"",
    usageContext:"",socialContext:"",pragmaticExplanation:"",translationEquivalents:[],
    collocations:[],classifiers:[],constructions:[],examples:[],lexicalRelations:[],
    relatedWords:[],commonMistakes:[],memoryTip:"",knowledgeLinks:[],practiceLinks:[],quickDistinctions:[]};
  const ex=(x)=>({sourceExpression:"我知道"+x+"。",targetExpression:"我认识"+x+"。",
    sourcePinyin:"Wǒ zhīdào.",targetPinyin:"Wǒ rènshi.",
    sourceTranslation:"VI source "+x,targetTranslation:"VI target "+x});
  const entry=(target,locale,dimensions,examples,extra={})=>({
    publicId:"qd-"+target,contentLocale:locale,targetExpression:target,participant:null,
    learnerExplanation:"",sourceUseWhen:"",targetUseWhen:"",
    comparisonRows:dimensions.map((label,i)=>({rowKey:"r"+i,label,sourceText:"Source "+i,targetText:"Target "+i})),
    contrastExamples:examples.map(ex),contextExamples:[],closingNote:"",...extra});
  const render=(entry)=>renderToStaticMarkup(React.createElement(support.default,{
    item:{...empty,quickDistinctions:[entry]},sourceExpression:"知道",
    labels:{quickDistinction:"Phân biệt từ"},
  }));
  const vi=render(entry("认识","vi",["Trọng tâm"],["A","B"]));
  // One header, one dimension and two paired examples: the header is not repeated.
  assert.equal((vi.match(/class="comparisonRow"/g)??[]).length,4);
  assert.equal((vi.match(/role="table"/g)??[]).length,1);
  assert.match(vi,/Ví dụ 1/);
  assert.match(vi,/Ví dụ 2/);
  assert.equal((vi.match(/data-comparison-contrast-examples="true"/g)??[]).length,2);
  assert.match(vi,/VI source A/);
  assert.match(vi,/VI target B/);
  assert.match(vi,/Ví dụ/);
  const en=render(entry("了解","en",["Focus","Scope","Context"],["C"]));
  assert.equal((en.match(/class="comparisonRow"/g)??[]).length,5);
  assert.match(en,/Examples/);
  const zh=render(entry("懂得","zh",["侧重点"],["D"]));
  assert.match(zh,/例子/);
  assert.match(zh,/Wǒ zhīdào/);
  assert.doesNotMatch(zh,/VI source D|VI target D/);
  const sparse=render(entry("理解","vi",[],["E"],{
    closingNote:"Lời kết độc lập",
    contextExamples:[{chinese:"这是另外一个例子。",pinyin:"Zhè shì lìngwài yí ge lìzi.",translation:"Ví dụ riêng."}],
  }));
  assert.equal((sparse.match(/class="comparisonRow"/g)??[]).length,3);
  assert.doesNotMatch(sparse,/comparisonRowLabel|comparisonCorner/);
  const repeated=render(entry("旁边","vi",["Ý nghĩa"],["F"],{sourceUseWhen:"Source  0 ",targetUseWhen:"Target 0"}));
  assert.equal((repeated.match(/Source\s+0/g)??[]).length,1);
  assert.equal((repeated.match(/Target 0/g)??[]).length,1);
  const separate=render(entry("旁边","vi",["Ý nghĩa"],["F"],{sourceUseWhen:"Gợi ý riêng",targetUseWhen:"Target 0"}));
  assert.match(separate,/data-side="source"><strong>知道<\/strong><p class="comparisonGuidance"><span>Gợi ý riêng/);
  assert.equal((separate.match(/Target 0/g)??[]).length,1);
  for(const html of [vi,en,zh,sparse,repeated,separate])
    assert.doesNotMatch(html,/<div[^>]*role="(?:rowheader|columnheader)"[^>]*>(?:<strong><\/strong>)?<\/div>/,"no empty heading cell");
  assert.match(sparse,/Lời kết độc lập/);
  assert.match(sparse,/Ví dụ riêng/);
  const old=render(entry("懂","vi",[],["legacy"],{
    sourceUseWhen:"Khi biết thông tin",targetUseWhen:"Khi hiểu nghĩa",
    contextExamples:[],closingNote:"",comparisonRows:[],
  }));
  assert.doesNotMatch(old,/class="comparisonRows"/);
  assert.match(old,/distinctionCompareGridSynced/);
});

test("approved Knowledge PR #124 uses common differences/examples sections without changing authored row labels", async () => {
  const React=require("react");
  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="./VocabularyRichText")
      return {__esModule:true,default:({text})=>React.createElement("span",null,text),
        VocabularyRichInline:({text})=>React.createElement("span",null,text)};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const empty={publicId:"ri",usage:null,usageNote:"",fullExplanation:"",
    usageContext:"",socialContext:"",pragmaticExplanation:"",translationEquivalents:[],
    collocations:[],classifiers:[],constructions:[],examples:[],lexicalRelations:[],
    relatedWords:[],commonMistakes:[],memoryTip:"",knowledgeLinks:[],practiceLinks:[],quickDistinctions:[]};
  const rowLabels={zh:["含义","侧重点"],vi:["Ý nghĩa","Trọng tâm"],en:["Meaning","Main focus"]};
  for(const locale of ["zh","vi","en"]){
    const entry={publicId:"qd-1",contentLocale:locale,targetExpression:"认识",participant:null,
      learnerExplanation:"",sourceUseWhen:"",targetUseWhen:"",
      comparisonRows:rowLabels[locale].map((label,i)=>({rowKey:"r"+i,label,sourceText:"知道"+i,targetText:"认识"+i})),
      contrastExamples:[{sourceExpression:"我知道那位作家。",targetExpression:"我认识那位作家。",
        sourcePinyin:"Wǒ zhīdào nà wèi zuòjiā.",targetPinyin:"Wǒ rènshi nà wèi zuòjiā.",
        sourceTranslation:"Tôi biết đến nhà văn ấy.",targetTranslation:"Tôi quen nhà văn ấy."}],
      contextExamples:[{chinese:"我知道这件事，但不太了解具体情况。",
        pinyin:"Wǒ zhīdào zhè jiàn shì, dàn bú tài liǎojiě jùtǐ qíngkuàng.",
        translation:"Bản dịch được giữ nguyên."}],closingNote:"Lời kết."};
    const html=renderToStaticMarkup(React.createElement(support.default,{
      item:{...empty,quickDistinctions:[entry]},sourceExpression:"知道",
      labels:{quickDistinction:"Phân biệt từ"},
    }));
    const sectionLabel=locale==="zh"?"主要区别":locale==="vi"?"Khác biệt chính":"Key differences";
    const exampleLabel=locale==="zh"?"例子":locale==="vi"?"Ví dụ":"Examples";
    assert.match(html,new RegExp(sectionLabel));
    assert.match(html,new RegExp(exampleLabel));
    for(const label of rowLabels[locale])assert.ok(html.includes(label),`authored ${locale} label lost: ${label}`);
    assert.equal((html.match(/data-comparison-section="differences"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-section="examples"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-contrast-examples="true"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-context-examples="true"/g)??[]).length,1);
    assert.equal((html.match(/class="comparisonRow"/g)??[]).length,5);
    assert.equal((html.match(/role="table"/g)??[]).length,1);
    assert.match(html,/我知道这件事，但不太了解具体情况。/);
    assert.match(html,/Lời kết。|Lời kết\./);
  }
  const css=await read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.module.css");
  assert.match(css,/\.comparisonFrame \{/);
  assert.match(css,/\.comparisonSectionHeading/);
  assert.match(css,/\.comparisonContextExamples \{[^}]*grid-column: span 2;/);
});


test("sections preserve authored ZH/VI/EN copy in public and draft parsers", async () => {
  const source=await read("lib/vocabularyDetail.ts");
  const draft=await read("lib/vocabularyDraftPreview.ts");
  function loadForTest(sourceCode, name, resolve) {
    const code=ts.transpileModule(sourceCode+"\nexport const __testQuick = "+name+";",{
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
    }).outputText;
    const module={exports:{}};
    vm.runInNewContext(code,{module,exports:module.exports,require:resolve});
    return module.exports;
  }
  const publicModule=loadForTest(source,"parseQuickDistinction",name=>{
    if(name==="@/lib/learnerLocaleRegistry")return {getLearnerLocale:()=>({code:"vi",fallbackLocaleCode:"en"})};
    throw Error("Unexpected public dependency: "+name);
  });
  const draftModule=loadForTest(draft,"parseQuickDistinction",name=>{
    if(name==="@/lib/vocabularyDetail")return publicModule;
    throw Error("Unexpected draft dependency: "+name);
  });
  const localizations={
    zh:{heading:"具体情况",text:"知道消息；不是“认识”一个人。"},
    vi:{heading:"Trường hợp cụ thể",text:"Biết tin tức; không đồng nghĩa “quen biết”."},
    en:{heading:"Specific context",text:"Know the news; not “know someone personally”."},
  };
  const section={section_key:"context",localizations};
  for(const locale of ["zh","vi","en"]){
    const raw={public_id:"quick-1",reading_item_public_id:"ri-1",target_expression:"认识",
      content_locale:locale,presentation_mode:"sections",content_sections:[section],
      comparison_rows:[],contrast_examples:[],context_examples:[],closing_note:"Note — "+locale};
    const one=publicModule.__testQuick(raw,"ri-1");
    const two=draftModule.__testQuick(raw,"ri-1","draft-quick");
    for(const quick of [one,two]){
      assert.ok(quick);
      assert.equal(quick.presentationMode,"sections");
      assert.equal(quick.contentSections.length,1);
      assert.equal(quick.contentSections[0].sectionKey,"context");
      assert.equal(quick.contentSections[0].heading,localizations[locale].heading);
      assert.equal(quick.contentSections[0].text,localizations[locale].text);
      assert.equal(quick.closingNote,"Note — "+locale);
    }
    const legacy=publicModule.__testQuick({...raw,presentation_mode:undefined,content_sections:undefined},"ri-1");
    assert.equal(Object.hasOwn(legacy,"presentationMode"),false);
    assert.equal(Object.hasOwn(legacy,"contentSections"),false);
    const table=draftModule.__testQuick({...raw,presentation_mode:"table",content_sections:undefined},"ri-1","draft-quick");
    assert.equal(table.presentationMode,"table");
    assert.equal(Object.hasOwn(table,"contentSections"),false);
  }
  assert.equal(publicModule.parseVocabularyComparisonSections([{...section,section_key:"Bad.Key"}],"zh").length,0);
  assert.equal(publicModule.parseVocabularyComparisonSections([section],"de").length,0);
});

test("sections render full-width ordered copy with common ground, examples and closing note",async()=>{
  const React=require("react");
  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="./VocabularyRichText")
      return {__esModule:true,default:({text})=>React.createElement("span",null,text),
        VocabularyRichInline:({text})=>React.createElement("span",null,text)};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const empty={publicId:"ri",usage:null,usageNote:"",fullExplanation:"",
    usageContext:"",socialContext:"",pragmaticExplanation:"",translationEquivalents:[],
    collocations:[],classifiers:[],constructions:[],examples:[],lexicalRelations:[],
    relatedWords:[],commonMistakes:[],memoryTip:"",knowledgeLinks:[],practiceLinks:[],quickDistinctions:[]};
  const copy={
    zh:["汉字特点","这是全文。"],
    vi:["Đặc điểm chữ Hán","Đây là toàn văn."],
    en:["Character distinction","This is the complete text."],
  };
  for(const locale of ["zh","vi","en"]){
    const entry={publicId:"q",targetExpression:"认识",contentLocale:locale,participant:null,
      learnerExplanation:"Common ground",sourceUseWhen:"",targetUseWhen:"",
      presentationMode:"sections",contentSections:[
        {sectionKey:"first",heading:copy[locale][0],text:copy[locale][1],contentLocale:locale},
        {sectionKey:"second",heading:"Second heading",text:"Second full text.",contentLocale:locale},
      ],comparisonRows:[],
      contrastExamples:[{sourceExpression:"我知道",targetExpression:"我认识",sourcePinyin:"Wǒ zhīdào",targetPinyin:"Wǒ rènshi",sourceTranslation:"source",targetTranslation:"target"}],
      contextExamples:[{chinese:"独立例句。",pinyin:"Dúlì lìjù.",translation:locale==="zh"?null:"Standalone translation."}],
      closingNote:"Authored closing."};
    const html=renderToStaticMarkup(React.createElement(support.default,{
      item:{...empty,quickDistinctions:[entry]},sourceExpression:"知道",labels:{quickDistinction:"Word comparison"},
    }));
    assert.equal((html.match(/data-comparison-mode="sections"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-content-section=/g)??[]).length,2);
    assert.ok(html.indexOf(copy[locale][0])<html.indexOf("Second heading"),"section order");
    assert.ok(html.includes(copy[locale][1]),"exact localized copy");
    assert.ok(html.includes("Common ground"));
    assert.equal((html.match(/data-comparison-section="differences"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-section="examples"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-contrast-examples="true"/g)??[]).length,1);
    assert.equal((html.match(/data-comparison-context-examples="true"/g)??[]).length,1);
    assert.ok(html.indexOf("Authored closing.")>html.indexOf("独立例句。"));
    const differencesRegion=html.split('data-comparison-section="differences"')[1]
      .split('data-comparison-section="examples"')[0];
    assert.doesNotMatch(differencesRegion,/class="comparisonRowLabel"/);
    assert.doesNotMatch(differencesRegion,/role="table"/);
    // Paired examples keep the aligned A/B grid, without an empty label column.
    assert.match(html,/class="comparisonPairs"/);
    assert.doesNotMatch(html,/class="comparisonRowLabel"/);
  }
  const css=await read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.module.css");
  assert.match(css,/\.comparisonContentSection \{/);
  assert.match(css,/\.comparisonContentSectionHeading \{/);
  assert.match(css,/\.comparisonContentSectionText \{/);
  assert.match(css,/\.comparisonRow \{[\s\S]*?grid-template-columns:/);
});

test("words with their own published page are links; the others stay plain text",async()=>{
  const React=require("react");
  const target=(displayForm,pronunciation)=>({displayForm,pronunciation,shortLabel:"nghĩa",contentLocale:"vi"});
  const item={publicId:"ri",usage:null,usageNote:"",fullExplanation:"",
    usageContext:"",socialContext:"",pragmaticExplanation:"",translationEquivalents:[],
    collocations:[],classifiers:[],constructions:[],examples:[],
    lexicalRelations:[{relationType:"near_synonym",target:target("懂","dǒng"),sourceRelationContext:null},
      {relationType:"antonym",target:target("恨","hèn"),sourceRelationContext:null}],
    relatedWords:[{target:target("知道","zhīdào")}],commonMistakes:[],memoryTip:"",knowledgeLinks:[],practiceLinks:[],
    quickDistinctions:[{publicId:"q",targetExpression:"认识",contentLocale:"vi",participant:null,learnerExplanation:"",
      sourceUseWhen:"",targetUseWhen:"",contrastExamples:[],contextExamples:[],closingNote:"",
      comparisonRows:[{rowKey:"r",label:"Ý nghĩa",sourceText:"a",targetText:"b"}]}]};

  // Synonyms, related words and compared words are looked up; the entry never links to itself.
  let asked;
  const {loadVocabularyWordLinks}=await compile("lib/vocabularyWordLinks.ts",name=>{
    assert.equal(name,"@/lib/characterVocabularyLinks");
    return {loadCharacterVocabularyLinks:async input=>{asked=input;return {};}};
  });
  await loadVocabularyWordLinks({displayForm:"知道",forms:[{text:"知道"}],pronunciations:[{readingItems:[item]}]},"vi",{uiLang:"vi"});
  assert.deepEqual(Array.from(asked.relations,row=>row.target_ref.target_descriptor.lookup_text),["懂","恨","认识"]);
  assert.deepEqual(Array.from(asked.glyphs),["知","道"]);

  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="next/link")
      return {__esModule:true,default:({href,children})=>React.createElement("a",{href},children)};
    if(name==="./VocabularyRichText")
      return {__esModule:true,default:({text})=>React.createElement("span",null,text),
        VocabularyRichInline:({text})=>React.createElement("span",null,text)};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const render=wordLinks=>renderToStaticMarkup(React.createElement(support.default,{
    item,sourceExpression:"爱",wordLinks,labels:{quickDistinction:"Phân biệt từ"}}));
  const html=render({懂:"/knowledge/vocabulary/a","知道 zhīdào":"/knowledge/vocabulary/b",认识:"/knowledge/vocabulary/c"});
  assert.match(html,/<strong><a href="\/knowledge\/vocabulary\/a">懂<\/a><\/strong>/);
  assert.match(html,/<strong><a href="\/knowledge\/vocabulary\/b">知道<\/a><\/strong>/);
  assert.match(html,/<strong><a href="\/knowledge\/vocabulary\/c">认识<\/a><\/strong>/);
  assert.match(html,/<strong>恨<\/strong>/);
  assert.doesNotMatch(render(undefined),/<a /);
});

test("dialogue examples show each speaker's pinyin and translation under that speaker's line",async()=>{
  const React=require("react");
  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="./VocabularyRichText")
      return {__esModule:true,default:({text})=>text,VocabularyRichInline:({text})=>text};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const example={publicId:"e",chineseText:"A：谢谢你！\nB：不客气。",pinyinText:"Xièxie nǐ!\nBú kèqi.",
    translationText:"Cảm ơn bạn!\nKhông có gì.",learnerExplanation:""};
  const render=item=>renderToStaticMarkup(React.createElement(support.default,{sourceExpression:"不客气",
    labels:{example:"Ví dụ",commonMistakes:"Lỗi thường gặp"},
    item:{publicId:"ri",usage:null,usageNote:"",fullExplanation:"",usageContext:"",socialContext:"",pragmaticExplanation:"",
      translationEquivalents:[],collocations:[],classifiers:[],constructions:[],examples:[],lexicalRelations:[],relatedWords:[],
      commonMistakes:[],memoryTip:"",knowledgeLinks:[],practiceLinks:[],quickDistinctions:[],...item}}));
  const order=(html,parts)=>{
    const at=parts.map(part=>html.indexOf(part));
    assert.ok(at.every((value,i)=>value>=0&&(i===0||value>at[i-1])),`${parts} in ${html}`);
  };
  order(render({examples:[example]}),["A：谢谢你！","Xièxie nǐ!","Cảm ơn bạn!","B：不客气。","Bú kèqi.","Không có gì."]);
  const mistake=render({commonMistakes:[{publicId:"m",incorrectExpression:"A：对不起。\nB：不客气。",incorrectPinyin:"Duìbuqǐ.\nBú kèqi.",
    incorrectTranslation:"Xin lỗi.\nKhông có gì.",correctExpression:null,learnerExplanation:""}]});
  order(mistake,["✕ A：对不起。","Duìbuqǐ.","Xin lỗi.","B：不客气。","Bú kèqi.","Không có gì."]);
  assert.equal(mistake.split("✕").length,2);

  // Lines that do not pair up are never matched by guesswork.
  const {exampleTurns}=exampleTurnsModule;
  assert.equal(exampleTurns("A：你好！\nB：你好！","Nǐ hǎo! Nǐ hǎo!",null).length,1);
  assert.equal(exampleTurns("我知道。","Wǒ zhīdào.","Mình biết.").length,1);
});

test("measure words show pinyin beside the Chinese and keep authored line breaks", async () => {
  const {splitClassifierNote}=classifierNoteModule;
  const split=note=>({...splitClassifierNote(note)});
  assert.deepEqual(split("dào · Đếm từng món.\nVí dụ: 三道菜 · sān dào cài — ba món"),
    {pinyin:"dào",explanation:"Đếm từng món.\nVí dụ: 三道菜 · sān dào cài — ba món"});
  assert.deepEqual(split("zhǒng · 用于表示疾病的种类。"),{pinyin:"zhǒng",explanation:"用于表示疾病的种类。"});
  assert.deepEqual(split("gè"),{pinyin:null,explanation:"gè"});
  assert.deepEqual(split(null),{pinyin:null,explanation:null});
  // Notes without leading pinyin stay exactly as authored.
  for(const note of ["Lượng từ thông dụng, như “一个好爸爸”.","Example · 一个包子","Đếm theo đĩa: 一盘菜 · yī pán cài"])
    assert.deepEqual(split(note),{pinyin:null,explanation:note});

  const React=require("react");
  const {RichText,Inline}=await getRendering();
  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="./VocabularyRichText") return {__esModule:true,default:RichText,VocabularyRichInline:Inline};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const html=renderToStaticMarkup(React.createElement(support.default,{sourceExpression:"菜",labels:{classifiers:"Lượng từ"},
    item:{publicId:"ri",usage:null,usageNote:"",fullExplanation:"",usageContext:"",socialContext:"",pragmaticExplanation:"",
      translationEquivalents:[],collocations:[],constructions:[],examples:[],lexicalRelations:[],relatedWords:[],
      commonMistakes:[],memoryTip:"",knowledgeLinks:[],practiceLinks:[],quickDistinctions:[],
      classifiers:[{publicId:"c",expression:"道",learnerNote:"dào · Đếm từng món.\nVí dụ: 三道菜"}]}}));
  assert.match(html,/<strong[^>]*>道<\/strong><span[^>]*>dào<\/span>/);
  assert.match(html,/Đếm từng món\.<br\/>Ví dụ: 三道菜/);
});

test("a sentence marked △ shows its mark after the right sentence, and ✕ keeps the wrong sentence first", async () => {
  const React=require("react");
  const {RichText,Inline}=await getRendering();
  const support=await compile("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx",name=>{
    if(name.endsWith("VocabularyRichSupport.module.css"))
      return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
    if(name==="./VocabularyRichText") return {__esModule:true,default:RichText,VocabularyRichInline:Inline};
    if(name==="@/lib/exampleTurns") return exampleTurnsModule;
    if(name==="@/lib/classifierNote") return classifierNoteModule;
    if(name==="@/lib/vocabularyMistakeMark") return mistakeMarkModule;
    return require(name);
  });
  const render=incorrectExpression=>renderToStaticMarkup(React.createElement(support.default,{sourceExpression:"词",
    labels:{commonMistakes:"Lỗi thường gặp"},
    item:{publicId:"ri",usage:null,usageNote:"",fullExplanation:"",usageContext:"",socialContext:"",pragmaticExplanation:"",
      translationEquivalents:[],collocations:[],classifiers:[],constructions:[],examples:[],lexicalRelations:[],relatedWords:[],
      memoryTip:"",knowledgeLinks:[],practiceLinks:[],quickDistinctions:[],
      commonMistakes:[{publicId:"m",incorrectExpression,correctExpression:"这是对的句子。",
        learnerExplanation:"**Tiêu đề lỗi**\n\nCâu đầu đúng.\n\nCâu sau khác ý."}]}}));

  const possible=render("△ 这是别的句子。");
  assert.ok(possible.indexOf("✓ 这是对的句子。")<possible.indexOf("△ 这是别的句子。"));
  assert.ok(possible.indexOf("✓")>=0);
  assert.equal(possible.split("△ ").length,2,"the mark is printed once");
  assert.doesNotMatch(possible,/✕/);
  assert.match(possible,/data-mistake-mark="possible"/);
  // The title and each authored paragraph stay separate.
  assert.match(possible,/<p[^>]*><strong>Tiêu đề lỗi<\/strong><\/p><p[^>]*>Câu đầu đúng\.<\/p><p[^>]*>Câu sau khác ý\.<\/p>/);

  const wrong=render("这是错的句子。");
  const [first,second]=[wrong.indexOf("✕ 这是错的句子。"),wrong.indexOf("✓ 这是对的句子。")];
  assert.ok(first>=0&&first<second);
  assert.doesNotMatch(wrong,/△/);
});

test("the pronunciation note renders authored emphasis, also for a word with one reading", async () => {
  const view=await read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx");
  assert.match(view,/!hasReadingNavigation && primaryPronunciation\?\.usage\?\.context/u);
  assert.match(view,/<LearnerInline text=\{primaryPronunciation\.usage\.context\} \/>/u);
  assert.match(view,/<small><LearnerInline text=\{pronunciation\.usage\.context\} \/><\/small>/u);
});
