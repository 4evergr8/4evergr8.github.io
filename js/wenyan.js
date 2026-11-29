/* ===========================================================
   文言文加密 / 解密（魔曰 Abracadabra）
   算法与密文格式来自 SheepChef/Abracadabra v3.8.0（AIPL-1.2）
   引擎由页面从 jsDelivr 按版本号加载（abracadabra-cn@3.8.0 的 ESM 构建），
   本文件只是一层薄封装，不含任何算法实现
   =========================================================== */
(function (global) {
  'use strict';

  var DEFAULT_KEY = 'ABRACADABRA';   // 与官网默认密钥一致

  function engine() {
    var L = global['abracadabra-cn'];
    if (!L || !L.Abracadabra) {
      if (global.__abraState === 'failed') {
        throw new Error('文言文引擎下载失败，检查网络后刷新页面重试');
      }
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
