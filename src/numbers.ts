// Arabic words and calendar, with Western digits even on an Arabic device.
export const numericLocale = 'ar-EG-u-nu-latn'
const number = new Intl.NumberFormat(numericLocale, {useGrouping:false})
const longDate = new Intl.DateTimeFormat(numericLocale, {dateStyle:'long'})

export const formatNumber = number.format
export const formatDate = longDate.format
export const twoDigits = (n:number) => formatNumber(n).padStart(2,'0')
export const clock = (seconds:number) =>
  formatNumber(Math.floor(seconds/60))+':'+twoDigits(Math.floor(seconds%60))
