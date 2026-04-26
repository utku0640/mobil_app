import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const modalHtml = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{margin:0;padding:0;box-sizing:border-box;}
body{background:#020815;font-family:sans-serif;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;}
h1{color:#00ffcc;font-size:15px;font-weight:700;letter-spacing:1.5px;margin-bottom:18px;text-shadow:0 0 10px #00ffcc88;}
.row{display:flex;flex-direction:row;gap:14px;padding:0 16px;overflow-x:auto;width:100vw;}
.row::-webkit-scrollbar{display:none;}
.card{
  flex:0 0 130px;background:rgba(4,18,44,0.92);border:1.5px solid #00ffcc33;
  border-radius:16px;padding:14px 10px 12px;display:flex;flex-direction:column;
  align-items:center;gap:8px;cursor:pointer;
  box-shadow:0 0 18px rgba(0,255,204,0.08);
  transition:border-color .2s,box-shadow .2s;
}
.card:hover{border-color:#00ffcc88;box-shadow:0 0 28px rgba(0,255,204,0.22);}
.card:active{transform:scale(.97);}
.scene{width:80px;height:80px;position:relative;display:flex;align-items:center;justify-content:center;}
.name{color:#b0e8e0;font-size:11px;font-weight:700;letter-spacing:.6px;text-align:center;}

/* ===== WIND TURBINE ===== */
.wt-mast{position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:6px;height:52px;background:linear-gradient(180deg,#aac8d8,#789aaa);border-radius:3px 3px 0 0;}
.wt-hub{position:absolute;bottom:48px;left:50%;transform:translateX(-50%);width:12px;height:12px;background:radial-gradient(circle at 35% 35%,#ddeeff,#7aaabb);border-radius:50%;z-index:2;}
.wt-blades{position:absolute;bottom:48px;left:50%;transform-origin:6px 6px;animation:wind 2.8s linear infinite;}
.wt-blade{position:absolute;width:6px;height:30px;background:linear-gradient(180deg,#e0f0ff,#8ab0c8);border-radius:3px 3px 0 0;left:3px;transform-origin:3px 30px;}
.wt-blade:nth-child(2){transform:rotate(120deg);}
.wt-blade:nth-child(3){transform:rotate(240deg);}
@keyframes wind{to{transform:rotate(360deg);}}

/* ===== SOLAR PANEL ===== */
.sol-sun{position:absolute;top:4px;left:50%;transform:translateX(-50%);width:20px;height:20px;background:radial-gradient(circle at 35% 35%,#ffffa0,#ffcc00,#ff8800);border-radius:50%;box-shadow:0 0 10px #ffcc0088,0 0 20px #ff880044;animation:solGlow 2s ease-in-out infinite;}
.sol-ray{position:absolute;top:14px;left:50%;width:2px;height:8px;background:#ffcc00;transform-origin:1px 0;border-radius:1px;opacity:.7;}
.sol-panel-wrap{position:absolute;bottom:4px;display:flex;gap:4px;}
.sol-panel{width:30px;height:38px;background:linear-gradient(135deg,#112244,#1a3a7a,#112266);border:1px solid #2255aa;border-radius:3px;display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:1px;padding:2px;position:relative;overflow:hidden;}
.sol-cell{background:linear-gradient(135deg,#1a3d88,#0e2255);}
.sol-shine{position:absolute;top:-100%;left:-50%;width:40%;height:200%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent);animation:shine 3s ease-in-out infinite;}
@keyframes solGlow{0%,100%{box-shadow:0 0 8px #ffcc0088,0 0 16px #ff880033}50%{box-shadow:0 0 16px #ffcc00cc,0 0 32px #ff880066}}
@keyframes shine{0%{left:-50%}60%,100%{left:140%}}

/* ===== DAM ===== */
.dam-sky{position:absolute;top:0;left:0;right:0;height:36px;background:linear-gradient(180deg,#0a1a3a,#0d2244);}
.dam-water{position:absolute;top:20px;left:0;right:0;height:24px;background:linear-gradient(180deg,#1a5588,#0d3366);overflow:hidden;}
.dam-wave{position:absolute;top:0;left:0;width:200%;height:100%;background:repeating-linear-gradient(90deg,transparent,transparent 10px,rgba(255,255,255,.08) 10px,rgba(255,255,255,.08) 11px);animation:waveMove 2s linear infinite;}
.dam-wall{position:absolute;top:18px;left:50%;transform:translateX(-50%);width:22px;height:50px;background:linear-gradient(180deg,#8899aa,#667788);border-radius:2px;}
.dam-wall::before{content:'';position:absolute;top:8px;left:2px;right:2px;height:2px;background:rgba(255,255,255,.2);box-shadow:0 8px 0 rgba(255,255,255,.15),0 16px 0 rgba(255,255,255,.1);}
.dam-flow{position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:10px;height:20px;background:linear-gradient(180deg,#2288cc,#1166aa);overflow:hidden;}
.dam-flow::after{content:'';position:absolute;left:0;top:-100%;width:100%;height:100%;background:linear-gradient(180deg,rgba(255,255,255,.4),transparent);animation:flowDown 1s linear infinite;}
.dam-ground{position:absolute;bottom:0;left:0;right:0;height:14px;background:linear-gradient(180deg,#445566,#334455);}
@keyframes waveMove{to{transform:translateX(-50%)}}
@keyframes flowDown{to{top:100%}}

/* ===== OIL REFINERY ===== */
.oil-ground{position:absolute;bottom:0;left:0;right:0;height:12px;background:#1a1a28;}
.oil-col{position:absolute;bottom:10px;background:linear-gradient(180deg,#889aaa,#556677);border-radius:2px 2px 0 0;}
.oil-c1{left:8px;width:12px;height:44px;}
.oil-c2{left:24px;width:10px;height:56px;}
.oil-c3{left:40px;width:12px;height:38px;}
.oil-c4{left:56px;width:8px;height:64px;}
.oil-pipe{position:absolute;bottom:26px;left:8px;width:60px;height:4px;background:#667788;border-radius:2px;}
.oil-flame{position:absolute;bottom:68px;left:57px;width:8px;height:12px;background:radial-gradient(ellipse at 50% 100%,#ffee00,#ff8800,#ff3300 60%,transparent);border-radius:50% 50% 20% 20%;animation:flicker .5s ease-in-out infinite alternate;}
.oil-smoke{position:absolute;width:6px;height:6px;border-radius:50%;background:rgba(160,160,170,.7);animation:smokePuff 3s ease-out infinite;}
.oil-sm1{bottom:56px;left:18px;animation-delay:0s;}
.oil-sm2{bottom:62px;left:28px;animation-delay:1s;}
.oil-sm3{bottom:52px;left:44px;animation-delay:2s;}
@keyframes flicker{0%{transform:scaleY(.85) scaleX(.9)}100%{transform:scaleY(1.15) scaleX(1.1)}}
@keyframes smokePuff{0%{transform:translateY(0) scale(1);opacity:.7}100%{transform:translateY(-28px) scale(2.5);opacity:0}}

/* ===== NUCLEAR ===== */
.nuc-tower{position:absolute;bottom:10px;background:linear-gradient(180deg,#99aaaa,#778899);}
.nuc-t1{left:10px;bottom:10px;width:26px;height:50px;clip-path:polygon(15% 100%,85% 100%,100% 0,0 0);}
.nuc-t2{left:44px;bottom:10px;width:22px;height:40px;clip-path:polygon(15% 100%,85% 100%,100% 0,0 0);}
.nuc-steam{position:absolute;width:14px;height:8px;border-radius:50%;background:rgba(200,220,220,.55);animation:steamRise 2.5s ease-out infinite;}
.nuc-s1{bottom:60px;left:12px;animation-delay:0s;}
.nuc-s2{bottom:60px;left:10px;animation-delay:.8s;}
.nuc-s3{bottom:50px;left:46px;animation-delay:.4s;}
.nuc-atom{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:28px;height:28px;}
.nuc-nucleus{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:8px;height:8px;background:radial-gradient(circle,#ffe080,#ffaa00);border-radius:50%;box-shadow:0 0 6px #ffaa00;}
.nuc-ring{position:absolute;top:50%;left:50%;width:28px;height:10px;border:1.5px solid rgba(80,200,180,.7);border-radius:50%;transform:translate(-50%,-50%);animation:atomSpin 2s linear infinite;}
.nuc-ring2{animation-duration:2.8s;animation-direction:reverse;transform:translate(-50%,-50%) rotate(60deg);}
.nuc-ring3{animation-duration:3.5s;transform:translate(-50%,-50%) rotate(120deg);}
.nuc-ground{position:absolute;bottom:0;left:0;right:0;height:12px;background:linear-gradient(180deg,#445555,#334444);}
@keyframes steamRise{0%{transform:translateY(0) scaleX(1);opacity:.6}100%{transform:translateY(-24px) scaleX(2);opacity:0}}
@keyframes atomSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}

/* ===== GEOTHERMAL ===== */
.geo-sky{position:absolute;top:0;left:0;right:0;height:30px;background:linear-gradient(180deg,#100818,#200a28);}
.geo-ground{position:absolute;bottom:0;left:0;right:0;height:36px;background:linear-gradient(180deg,#3a2a1a,#2a1a0a);}
.geo-lava{position:absolute;bottom:0;left:10px;right:10px;height:14px;background:radial-gradient(ellipse,#ff6600,#cc2200 60%,transparent);border-radius:50%;animation:lavaGlow 1.5s ease-in-out infinite;opacity:.85;}
.geo-rock{position:absolute;bottom:12px;left:0;right:0;height:24px;background:linear-gradient(180deg,#4a3a2a,#3a2a18);clip-path:polygon(0 100%,5% 60%,15% 80%,28% 50%,40% 70%,55% 45%,68% 65%,80% 42%,92% 60%,100% 40%,100% 100%);}
.geo-drill{position:absolute;bottom:34px;left:50%;transform:translateX(-50%);width:10px;height:28px;background:linear-gradient(180deg,#88aacc,#557799);border-radius:2px 2px 0 0;}
.geo-drill::after{content:'';position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:8px solid #66aacc;}
.geo-platform{position:absolute;bottom:60px;left:50%;transform:translateX(-50%);width:36px;height:6px;background:#667788;border-radius:2px;}
.geo-vent{position:absolute;width:10px;height:6px;border-radius:50%;background:rgba(200,230,230,.5);animation:geoSteam 2s ease-out infinite;}
.geo-v1{bottom:64px;left:22px;animation-delay:0s;}
.geo-v2{bottom:64px;left:48px;animation-delay:.7s;}
@keyframes lavaGlow{0%,100%{opacity:.7;transform:scaleX(1)}50%{opacity:1;transform:scaleX(1.1)}}
@keyframes geoSteam{0%{transform:translateY(0) scaleX(1);opacity:.6}100%{transform:translateY(-22px) scaleX(2.5);opacity:0}}
</style>
</head>
<body>
<h1>ENERJİ KAYNAKLARI</h1>
<div class="row">

  <!-- WIND -->
  <div class="card" onclick="sel(this,'wind')">
    <div class="scene">
      <div class="wt-mast"></div>
      <div class="wt-hub"></div>
      <div class="wt-blades" style="bottom:48px;left:calc(50% - 6px)">
        <div class="wt-blade"></div>
        <div class="wt-blade"></div>
        <div class="wt-blade"></div>
      </div>
    </div>
    <div class="name">Rüzgar Gülü</div>
  </div>

  <!-- SOLAR -->
  <div class="card" onclick="sel(this,'solar')">
    <div class="scene">
      <div class="sol-sun"></div>
      ${[0,45,90,135,180,225,270,315].map(d=>`<div class="sol-ray" style="transform:translateX(-1px) rotate(${d}deg) translateY(-14px);top:4px;"></div>`).join('')}
      <div class="sol-panel-wrap">
        <div class="sol-panel">${'<div class="sol-cell"></div>'.repeat(9)}<div class="sol-shine"></div></div>
        <div class="sol-panel">${'<div class="sol-cell"></div>'.repeat(9)}<div class="sol-shine" style="animation-delay:.8s"></div></div>
      </div>
    </div>
    <div class="name">Güneş Paneli</div>
  </div>

  <!-- DAM -->
  <div class="card" onclick="sel(this,'dam')">
    <div class="scene">
      <div class="dam-sky"></div>
      <div class="dam-water"><div class="dam-wave"></div></div>
      <div class="dam-wall"></div>
      <div class="dam-flow"></div>
      <div class="dam-ground"></div>
    </div>
    <div class="name">Baraj</div>
  </div>

  <!-- OIL -->
  <div class="card" onclick="sel(this,'oil')">
    <div class="scene">
      <div class="oil-col oil-c1"></div>
      <div class="oil-col oil-c2"></div>
      <div class="oil-col oil-c3"></div>
      <div class="oil-col oil-c4"></div>
      <div class="oil-pipe"></div>
      <div class="oil-flame"></div>
      <div class="oil-smoke oil-sm1"></div>
      <div class="oil-smoke oil-sm2"></div>
      <div class="oil-smoke oil-sm3"></div>
      <div class="oil-ground"></div>
    </div>
    <div class="name">Petrol Rafinesi</div>
  </div>

  <!-- NUCLEAR -->
  <div class="card" onclick="sel(this,'nuclear')">
    <div class="scene">
      <div class="nuc-tower nuc-t1"></div>
      <div class="nuc-tower nuc-t2"></div>
      <div class="nuc-steam nuc-s1"></div>
      <div class="nuc-steam nuc-s2"></div>
      <div class="nuc-steam nuc-s3"></div>
      <div class="nuc-atom">
        <div class="nuc-nucleus"></div>
        <div class="nuc-ring"></div>
        <div class="nuc-ring nuc-ring2"></div>
        <div class="nuc-ring nuc-ring3"></div>
      </div>
      <div class="nuc-ground"></div>
    </div>
    <div class="name">Nükleer Santral</div>
  </div>

  <!-- GEOTHERMAL -->
  <div class="card" onclick="sel(this,'geo')">
    <div class="scene">
      <div class="geo-sky"></div>
      <div class="geo-platform"></div>
      <div class="geo-drill"></div>
      <div class="geo-vent geo-v1"></div>
      <div class="geo-vent geo-v2"></div>
      <div class="geo-rock"></div>
      <div class="geo-ground"></div>
      <div class="geo-lava"></div>
    </div>
    <div class="name">Jeotermal</div>
  </div>

</div>
<script>
function sel(el,id){
  document.querySelectorAll('.card').forEach(c=>c.style.borderColor='#00ffcc33');
  el.style.borderColor='#00ffcc';
  if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(id);
}
</script>
</body>
</html>`;

export default function EnergyButton({ onSelect }) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable style={styles.button} onPress={() => setVisible(true)}>
        <Text style={styles.icon}>⚡</Text>
        <Text style={styles.label}>Kaynaklar</Text>
      </Pressable>

      <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
        <SafeAreaView style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setVisible(false)} />
          <View style={styles.sheet}>
            <Pressable style={styles.closeBtn} onPress={() => setVisible(false)}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
            <WebView
              source={{ html: modalHtml }}
              style={styles.webview}
              scrollEnabled={false}
              onMessage={e => {
                if (onSelect) onSelect(e.nativeEvent.data);
              }}
              backgroundColor="#020815"
            />
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 18,
    right: 136,
    width: 108,
    alignItems: 'center',
    backgroundColor: 'rgba(2, 8, 21, 0.88)',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#ffcc0055',
    paddingBottom: 10,
    paddingTop: 8,
    shadowColor: '#ffcc00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  icon: {
    fontSize: 28,
    lineHeight: 34,
  },
  label: {
    color: '#ffcc00',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    height: 260,
    backgroundColor: '#020815',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1.5,
    borderColor: '#ffcc0033',
    overflow: 'hidden',
  },
  closeBtn: {
    position: 'absolute',
    top: 10,
    right: 14,
    zIndex: 10,
    padding: 4,
  },
  closeText: {
    color: '#ffcc0088',
    fontSize: 18,
    fontWeight: '700',
  },
  webview: {
    flex: 1,
    backgroundColor: '#020815',
  },
});
