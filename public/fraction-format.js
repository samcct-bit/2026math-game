// 同一份文字可用於答案比對、直式顯示及讀屏。
export function format(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/(?:(\d+)又)?(\d+)\/(\d+)/g, (_, whole, n, d) =>
      `<span class="f-number" role="img" aria-label="${whole ? whole + '又' : ''}${d}分之${n}">${whole || ''}<span class="f-stack"><span>${n}</span><span>${d}</span></span></span>`);
}
