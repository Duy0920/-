(function () {
  // ===== CẤU HÌNH (sửa ở đây) =====
  var CONFIG = {
    count: 45,          // số hạt tuyết (nhiều quá sẽ tốn pin)
    minSize: 3,         // kích thước nhỏ nhất (px)
    maxSize: 8,         // kích thước lớn nhất (px)
    minDuration: 7000,  // thời gian rơi nhanh nhất (ms)
    maxDuration: 14000, // thời gian rơi chậm nhất (ms)
    maxDrift: 40,       // độ lắc ngang tối đa (px)
    color: "#ffffff",
    // Các component để thử gắn hiệu ứng, thử lần lượt tới khi thành công.
    targets: ["MessagesWrapper", "Messages", "ChatView", "Chat"],
  };
  // =================================

  var metro = vendetta.metro;
  var React = metro.common.React;
  var RN = metro.common.ReactNative;
  var View = RN.View, Animated = RN.Animated, Easing = RN.Easing, Dimensions = RN.Dimensions;

  function toast(text) {
    try { vendetta.ui.toasts.showToast(text); } catch (e) {}
  }

  function Flake(props) {
    var h = props.h, w = props.w;
    var anim = React.useRef(new Animated.Value(0)).current;
    var spec = React.useMemo(function () {
      var r = Math.random;
      return {
        x: r() * w,
        size: CONFIG.minSize + r() * (CONFIG.maxSize - CONFIG.minSize),
        dur: CONFIG.minDuration + r() * (CONFIG.maxDuration - CONFIG.minDuration),
        delay: r() * CONFIG.maxDuration,
        drift: (r() * 2 - 1) * CONFIG.maxDrift,
        opacity: 0.4 + r() * 0.6,
      };
    }, []);

    React.useEffect(function () {
      var loop = Animated.loop(
        Animated.timing(anim, {
          toValue: 1,
          duration: spec.dur,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      var t = setTimeout(function () { loop.start(); }, spec.delay);
      return function () { clearTimeout(t); loop.stop(); };
    }, []);

    var translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-20, h + 20] });
    var translateX = anim.interpolate({
      inputRange: [0, 0.25, 0.5, 0.75, 1],
      outputRange: [0, spec.drift, 0, -spec.drift, 0],
    });

    return React.createElement(Animated.View, {
      style: {
        position: "absolute",
        left: spec.x,
        top: 0,
        width: spec.size,
        height: spec.size,
        borderRadius: spec.size / 2,
        backgroundColor: CONFIG.color,
        opacity: spec.opacity,
        transform: [{ translateY: translateY }, { translateX: translateX }],
      },
    });
  }

  function SnowOverlay() {
    var dim = Dimensions.get("window");
    var ids = React.useMemo(function () {
      var a = [];
      for (var i = 0; i < CONFIG.count; i++) a.push(i);
      return a;
    }, []);
    return React.createElement(
      View,
      {
        pointerEvents: "none", // không chặn cảm ứng, vẫn bấm/cuộn chat bình thường
        style: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" },
      },
      ids.map(function (i) {
        return React.createElement(Flake, { key: i, w: dim.width, h: dim.height });
      })
    );
  }

  var unpatches = [];

  return {
    onLoad: function () {
      try {
        for (var i = 0; i < CONFIG.targets.length; i++) {
          var name = CONFIG.targets[i];
          var mod = metro.findByName(name, false);
          if (!mod || typeof mod.default !== "function") continue;

          var undo = vendetta.patcher.after("default", mod, function (args, ret) {
            if (!ret) return ret;
            return React.createElement(
              View,
              { style: { flex: 1 } },
              ret,
              React.createElement(SnowOverlay, { key: "snowfall-overlay" })
            );
          });
          unpatches.push(undo);
          toast("Snowfall: đã gắn vào " + name);
          return;
        }
        toast("Snowfall: không tìm thấy chỗ gắn, hãy báo lại cho người viết");
      } catch (e) {
        toast("Snowfall lỗi: " + (e && e.message ? e.message : e));
      }
    },
    onUnload: function () {
      unpatches.forEach(function (u) { try { u(); } catch (e) {} });
      unpatches = [];
    },
  };
})()
