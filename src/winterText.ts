// Dates use the visitor's local calendar. Nothing about the couple is inferred.
export const season=2027
export const winter={
  christmas:'ليلة الميلاد',
  greeting:(name:string)=>name.trim()?'كلّ عام وأنتِ عالمي يا '+name:'كلّ عام وأنتِ عالمي',
  midnight:'أمنية رأس السنة',
  before:'حتّى نودّع عام '+season,
  welcome:'أهلًا بعام '+(season+1),
  units:['يوم','ساعة','دقيقة','ثانية'],
  choose:(name:string)=>'اختاري أمنيّةً يا '+name+'، واقرئي ما خبّأته لكِ فيها.',
  another:'أمنيّة أخرى',
  address:(name:string)=>'إلى '+name+'، في أوّل دقيقة من العام',
  wishes:[
    {name:'بيت',text:'أتمنّى لنا بيتًا صغيرًا نختلف فيه على موضع الشجرة، ثم نتّفق على أن نترك أضواءها مشتعلة حتّى الصباح.'},
    {name:'سفر',text:'أتمنّى أن نُخطئ الطريق معًا في مدينةٍ نراها لأوّل مرّة، فنكتشف مقهًى صغيرًا، ونعود إليه كلّ عام عن قصد.'},
    {name:'وقت',text:'أتمنّى أن يتأنّى العام قليلًا. أريد وقتًا أسمع فيه تفاصيل يومكِ كلّها، حتّى تلك التي تبدئينها بقولكِ «موش مهمّ».'}
  ],
  closing:'ومهما كانت أمنيّتكِ، فأنتِ أمنيّتي.',
  signature:(name:string)=>'بكلّ حبّ، '+name
}
