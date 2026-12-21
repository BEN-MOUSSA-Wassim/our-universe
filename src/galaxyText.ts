import { ar } from './copy'

export const galaxyText = {
  progress: (count:number,total:number) => `اكتشفتِ ${ar(count)} نجمة من أصل ${ar(total)} نجمة`,
  star: (i:number) => `نجمة رقم ${ar(i+1)}`,
  seen:'اكتشفتِها',
  hint:'المسي نجمةً لتفتحي ذكراها، واسحبي لتديري المجرّة.',
  complete:'اكتمل القلب، وفي كلّ نجمةٍ منه أنتِ.',
  next:'اكتشفي نجمةً جديدة',
  grid:'ألبوم النجوم',
  field:'العودة إلى المجرّة',
  heart:'قلب من نجوم حكايتنا',
  memories:'نجوم حكايتنا',
  revisit:'عودي إلى أوّل نجمة',
}
