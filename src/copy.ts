import { defaultQuiz, defaultSecrets } from './gameText'
import { chapterOpenings, poems } from './narration'
import type { Config, Progress } from './types'
import {formatDate} from './numbers'
export const defaults: Config = {
  chapter:{voices:{noon:'',duet:'',pulse:'',rain:'',hug:'',next:''},photoId:'',reward:'يا ياسمين، هذه دعوة لموعدٍ بلا هواتف. اختاري أغنيةً ومكانًا تحبّينه، ودعي لي القهوة وأوّل رقصة. ♡'},
  names:['وسيم','ياسمين'],
  intro:'على ضوء شجرة الميلاد، أُهديكِ من قلبي هذا العالم الصغير.',
  final:'ربما لا أستطيع أن أهديكِ الكون بأكمله، لكنني استطعت أن أصنع لكِ كونًا صغيرًا، يحمل ذكرياتنا وضحكاتنا وأحلامنا.\n\nهذا العالم ليس مجرد صور، بل هو جزء من قلبي، وجزء من حكايتنا التي أتمنى أن تستمر إلى الأبد.\n\nأنتِ أجمل صدفة، وأجمل اختيار، وأجمل نجمة في عالمي.',
  ending:'حكايتنا مستمرة... ♡',
  music:'', dedication:{text:'',voice:''}, edits:{}, places:[], quiz:defaultQuiz, secrets:defaultSecrets,puzzleId:'',
  dreams:[{id:'d1',kind:'dream',title:'أن نشاهد شروق الشمس معًا من فوق الغيوم'},{id:'d2',kind:'project',title:'أن نصنع ألبومًا بأيدينا ونكتب على ظهر كلّ صورة'},{id:'d3',kind:'trip',title:'أن نسافر إلى مكان نرى فيه الشفق القطبيّ'}],
  letters:[],events:[],
  poems,
  episodes:['حين بدأت الحكاية','عندما أصبحنا نحن','لحظات لا تُنسى','تفاصيل أحبّها فيكِ','أحلامنا القادمة','حكاية بلا نهاية'],
  chapters:chapterOpenings,
  labels:{galaxy:'كوكب الذكريات',museum:'متحف حبّنا',map:'خريطة حكايتنا',cinema:'سينما عالمنا',book:'كتاب حكايتنا',secrets:'صندوق الأسرار',games:'تحديات الحب',future:'كوكب المستقبل'}
}
export const emptyProgress: Progress = {visited:[],stars:[],fragments:[],won:[],secrets:[],dreams:[],capsules:[],wishes:[]}
export const ui = {
  title:'عالمنا الخاص',brand:'OUR UNIVERSE',skip:'تخطّي المقدمة',enter:'ادخلي عالمنا',settings:'الإعدادات',exit:'إغلاق',volume:'مستوى الصوت',on:'تشغيل الموسيقى',off:'إيقاف الموسيقى',full:'ملء الشاشة',window:'الخروج من ملء الشاشة',admin:'إدارة عالمنا',restart:'العودة إلى المقدّمة',home:'العودة إلى الكواكب',
  light:'وضع خفيف',reduced:'تقليل الحركة',hint:'اختاري كوكبًا لتبدئي رحلتكِ',explored:'كواكب زرتِها',reward:'الرسالة الأخيرة',unlock:'زوري الكواكب الثمانية لتفتحي الرسالة الأخيرة', loading:'لحظة من فضلكِ…',error:'تعذّر فتح ألبومنا. تحقّقي من تشغيل الخادم المحلي.', retry:'أعيدي المحاولة', empty:'أضيفي صورة من إدارة عالمنا لتبدئي الحكاية.', photo:'صورة من حكايتنا',next:'الصورة التالية',prev:'الصورة السابقة',native:'الدقّة الأصلية',small:'الدقّة العادية',shard:'اجمعي قطعة القلب',found:'وجدتِ قطعة من القلب!',play:'استمعي إلى رسالتي',greeting:'إلى',progress:'تقدّم الرحلة',adminIntro:'للتخصيص وإضافة الصور',from:'من',mutefx:'المؤثّرات الصوتية',install:'تثبيت عالمنا',finaleSkip:'اقرئي الرسالة',noAudio:'تعذّر تشغيل الملفّ الصوتيّ',noFull:'ملء الشاشة غير متاح هنا',mapTitle:'خريطة حكايتنا',orbitHint:'استخدمي الأسهم للتنقّل',galaxy:'مجرّة الذكريات',
}
export {formatNumber as ar} from './numbers'
export const prettyDate = (s?:string) => s && !isNaN(Date.parse(s)) ? formatDate(new Date(s.length===10?s+'T12:00:00':s)) : ''
