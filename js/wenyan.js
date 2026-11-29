/* ===========================================================
   文言文加密 / 解密（魔曰 Abracadabra）
   算法与密文格式来自 SheepChef/Abracadabra 的浏览器构建 v3.8.0
   （AIPL-1.2，全文见 js/vendor/abracadabra-cn.LICENSE.md）
   本文件只是一层薄封装，真正的实现全在 vendor/abracadabra-cn.min.js 里
   =========================================================== */
(function (global) {
  'use strict';

  var DEFAULT_KEY = 'ABRACADABRA';   // 与官网默认密钥一致

  function engine() {
    var L = global['abracadabra-cn'];
    if (!L || !L.Abracadabra) {
      throw new Error('文言文引擎还在加载（约 4.8 MB），稍等几秒再点一次');
    }
    return L.Abracadabra;
  }

  function run(text, mode, key) {
    var A = engine();
    var inst = new A();
    inst.WenyanInput(text, mode, key || DEFAULT_KEY);
    return inst.Output();
  }

  global.ToyWenyan = {
    DEFAULT_KEY: DEFAULT_KEY,
    encode: function (text, key) { return run(text, 'ENCRYPT', key); },
    decode: function (text, key) { return run(text, 'DECRYPT', key); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
