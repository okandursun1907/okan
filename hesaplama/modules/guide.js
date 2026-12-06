// Modül: Kullanım Kılavuzu ve Teorik Açıklamalar
(() => {
  const TOC = [
    ['k-genel', 'Platforma genel bakış'],
    ['k-veri', 'Veriler nereden geliyor?'],
    ['k-tvm', 'Kılavuz: Paranın Zaman Değeri'],
    ['k-arb', 'Kılavuz: Faiz Arbitrajı'],
    ['k-enf', 'Kılavuz: Enflasyon Hesabı'],
    ['t-tvm', 'Teori: Paranın zaman değeri ve formülleri'],
    ['t-enf', 'Teori: Enflasyon nedir?'],
    ['t-avantaj', 'Teori: Enflasyon nasıl avantaja dönüştürülür?'],
    ['t-devlet', 'Teori: Devletler borcu nasıl eritir / siler?'],
    ['t-arb', 'Teori: Faiz arbitrajı'],
    ['k-sss', 'Sık sorulan sorular ve uyarılar']
  ];

  const f = (s) => `<div class="formula">${s}</div>`;

  const BODY = `
  <section class="card doc" id="k-genel"><h2>1. Platforma genel bakış</h2>
    <p>Finansal Hesaplama Merkezi, farklı ülkelerdeki faiz, enflasyon ve kur verilerini otomatik çekerek paranın zaman içindeki değerini hesaplayan modüler bir araçtır. Sol menüdeki her başlık ayrı bir modüldür:</p>
    <ul>
      <li><b>⏳ Paranın Zaman Değeri:</b> Bir ülkede büyük bir bankanın mevduatına para yatırdığınızda; vergi sonrası faiz gelirini, enflasyondan arındırılmış değeri ve dolar karşılığını gösterir.</li>
      <li><b>🔀 Faiz Arbitrajı:</b> Bir ülkeden borç alıp başka bir ülkede faize yatırmanın, kur değişimi ve maliyetler sonrasında kâr bırakıp bırakmadığını hesaplar.</li>
      <li><b>🎓 Enflasyon Hesabı:</b> Faiz olmadan, yalnızca enflasyonun borç alan ve borç veren üzerindeki etkisini gösteren eğitim modülüdür.</li>
      <li><b>Yakında:</b> Mortgage hesaplama, off-plan taksit planı, kira geliriyle mortgage ödeme.</li>
    </ul>
    <p><b>Ortak kullanım kuralları:</b></p>
    <ul>
      <li>Otomatik gelen her değerin (faiz, vergi, enflasyon, kur) <b>üzerine yazabilirsiniz</b>. Elle girilen değerin altında "✍️ Elle girildi" yazar.</li>
      <li><b>↺ Otomatik değerlere dön</b> bağlantısı elle girilenleri siler ve internetteki değerlere döner.</li>
      <li>Her değerin altındaki gri satır, verinin <b>kaynağını ve tarihini</b> gösterir. ⚠️ işareti yedek (canlı olmayan) değer demektir.</li>
      <li>Hesap tabloları <b>⬇ CSV / Excel</b> düğmesiyle indirilebilir (Excel Türkçe ayarlarla doğrudan açar).</li>
      <li>Tablolarda bir ülke adına tıklamak, o ülkeyi seçip sayfanın başına götürür.</li>
    </ul></section>

  <section class="card doc" id="k-veri"><h2>2. Veriler nereden geliyor?</h2>
    <table class="tbl compact left-all"><thead><tr><th>Veri</th><th>Kaynak</th><th>Güncellik</th></tr></thead><tbody>
      <tr><td>Banka mevduat faizleri</td><td>Her ülkenin büyük bir bankasının ~1 yıllık mevduat ürünü (banka adı, ürün ve kaynak linki ekranda)</td><td>Bankaların açık API'si olmadığından tablo elle güncellenir; tarih her satırda yazar</td></tr>
      <tr><td>Faiz geliri vergisi</td><td>Ülke vergi mevzuatı (yerleşik birey, kaynakta kesinti)</td><td>Elle güncellenir; yaklaşık değerdir</td></tr>
      <tr><td>Enflasyon</td><td>IMF Dünya Ekonomik Görünüm (bu yılın tahmini); yoksa World Bank son yıllık TÜFE</td><td>Otomatik, yılda iki kez güncellenir</td></tr>
      <tr><td>Merkez bankası politika faizi</td><td>BIS (Uluslararası Ödemeler Bankası)</td><td>Otomatik, günlük</td></tr>
      <tr><td>Döviz kurları</td><td>open.er-api.com (yedek: Avrupa Merkez Bankası)</td><td>Otomatik, günlük</td></tr>
      <tr><td>5 yıllık kur trendi</td><td>Avrupa Merkez Bankası geçmiş kurları; olmayan para birimleri için World Bank yıllık ortalama kur</td><td>Otomatik</td></tr>
    </tbody></table>
    <p class="muted small">Sayfanın üstündeki gri şerit her kaynağın durumunu gösterir: "canlı" yazıyorsa veri internetten çekilmiştir.</p></section>

  <section class="card doc" id="k-tvm"><h2>3. Kılavuz: Paranın Zaman Değeri</h2>
    <ol>
      <li><b>Ülkeyi seçin.</b> Listenin üstünde banka verisi olan ülkeler, altında ülke ortalaması kullanılanlar yer alır.</li>
      <li><b>Tutarı ve süreyi girin.</b> Süre varsayılan olarak 1 yıldır; 0,5 = 6 ay, 2 = 2 yıl gibi girebilirsiniz.</li>
      <li><b>Otomatik gelen değerleri kontrol edin:</b> banka faizi, vergi/stopaj, enflasyon, dolar kuru ve beklenen yıllık kur değişimi.</li>
      <li><b>Sonucu okuyun:</b>
        <ul>
          <li><i>Net faiz geliri:</i> vergi düşüldükten sonra elinize geçen faiz.</li>
          <li><i>Enflasyondan arındırılmış vade sonu:</i> vade sonundaki paranın bugünün fiyatlarıyla alım gücü.</li>
          <li><i>Reel yıllık getiri:</i> pozitifse mevduat enflasyonu yeniyor, negatifse alım gücünüz eriyor.</li>
          <li><i>Dolar karşılığı:</i> vade başı tutar bugünkü kurla; vade sonu tutar (enflasyondan arındırılmış) son 5 yılın ortalama kur değişimiyle tahmin edilen kurla dolara çevrilir ve ABD'de dolar mevduatında tutmakla karşılaştırılır.</li>
        </ul></li>
      <li><b>Hesap tablosu</b> dönem dönem (bankanın faiz ekleme sıklığına göre) bakiyeyi, vergiyi, reel değeri ve dolar karşılığını gösterir.</li>
      <li><b>Ülkeler arası karşılaştırma</b> aynı süre ve her ülkenin kendi vergisiyle tüm ülkeleri dolar bazında reel getiriye göre sıralar.</li>
    </ol></section>

  <section class="card doc" id="k-arb"><h2>4. Kılavuz: Faiz Arbitrajı</h2>
    <ol>
      <li><b>Borç alınan ülke:</b> Ülkeyi seçin; faiz kaynağını (banka mevduatı, politika faizi, kredi faizi) ve bankanın ekleyeceği marjı girin. Bireysel borçlanma faizi her zaman politika faizinin üstündedir; marjı gerçekçi girin.</li>
      <li><b>Yatırım yapılan ülke:</b> Paranın değerlendirileceği ülke ve faiz oranı.</li>
      <li><b>İşlem:</b> Borç tutarı (borç alınan para biriminde), vade (ay), spot kur, kur çevirme maliyeti ve faiz vergisi.</li>
      <li><b>Kur senaryosu seçin:</b>
        <ul>
          <li><i>Son 5 yılın ortalama kur değişimi</i> (varsayılan)</li>
          <li><i>Enflasyon farkı kadar (PPP)</i> – iki ülke arasındaki enflasyon farkı kadar kur değişir</li>
          <li><i>Kur sabit kalır</i> – en iyimser senaryo</li>
          <li><i>Elle yıllık değer kaybı</i></li>
          <li><i>Piyasa forward kuru</i> – bankanın vadeli kur teklifini girerseniz kur riski kapatılmış (risksiz) arbitrajı test eder</li>
        </ul></li>
      <li><b>Sonucu okuyun:</b> Kâr/zarar, <i>başabaş değer kaybı</i> (yatırım yapılan paranın kârı sıfırlamadan önce ne kadar değer kaybedebileceği), teorik forward kur ve kur senaryoları tablosu.</li>
      <li><b>Fırsat taraması:</b> Seçili ülkeden borçlanıp diğer tüm ülkelerde değerlendirmeyi karşılaştırır.</li>
    </ol></section>

  <section class="card doc" id="k-enf"><h2>5. Kılavuz: Enflasyon Hesabı</h2>
    <ol>
      <li><b>Borç aldım / Borç verdim</b> seçin.</li>
      <li>Ülkeyi, tutarı ve süreyi (ay) girin; hazır düğmelerle 1 ay–5 yıl seçebilirsiniz.</li>
      <li>Sonuç, süre sonunda aynı tutar geri ödendiğinde o paranın <b>bugünkü değerini</b>, borçlunun kazancını / alacaklının kaybını ve alım gücünü korumak için geri ödenmesi gereken tutarı gösterir.</li>
      <li>Alttaki tablo tüm ülkelerin enflasyonunu ve 100 birim paranın aynı sürede ne kadar eridiğini karşılaştırır.</li>
    </ol></section>

  <section class="card doc" id="t-tvm"><h2>6. Teori: Paranın zaman değeri</h2>
    <p><b>Tanım:</b> Bugün elinizdeki 1 lira, gelecekte alacağınız 1 liradan daha değerlidir. Çünkü bugünkü parayı (1) faize yatırıp büyütebilir, (2) enflasyon onu eritmeden harcayabilir ve (3) geleceğin belirsizliğinden (ödenmeme riski) kaçınabilirsiniz. Paranın zaman değeri, farklı tarihlerdeki para tutarlarını karşılaştırılabilir hale getiren temel finans ilkesidir.</p>
    <h3>Temel formüller</h3>
    <p><b>Gelecek değer (bileşik faiz):</b></p>
    ${f('FV = PV × (1 + r / m)<sup>m × n</sup>')}
    <p class="small">PV: bugünkü tutar · r: yıllık nominal faiz · m: yılda faiz ekleme sayısı · n: yıl</p>
    <p><b>Bugünkü değer (iskonto):</b></p>
    ${f('PV = FV ÷ (1 + r / m)<sup>m × n</sup>')}
    <p><b>Efektif yıllık faiz:</b> Faiz yılda birden fazla eklenirse gerçek yıllık getiri nominal orandan yüksek olur.</p>
    ${f('EAR = (1 + r / m)<sup>m</sup> − 1')}
    <p class="small">Örnek: %38 nominal faiz aylık yenilenirse efektif faiz (1 + 0,38/12)<sup>12</sup> − 1 ≈ %45,4 olur.</p>
    <p><b>Sürekli bileşik faiz:</b> ${f('FV = PV × e<sup>r × n</sup>')}</p>
    <p><b>Düzenli ödeme birikimi (anüite):</b></p>
    ${f('FV = PMT × [ (1 + i)<sup>N</sup> − 1 ] ÷ i')}
    <p class="small">PMT: dönemlik ödeme · i: dönemlik faiz · N: dönem sayısı</p>
    <p><b>Vergi sonrası faiz:</b> ${f('i<sub>net</sub> = i × (1 − vergi oranı)')}</p>
    <p><b>Reel faiz (Fisher denklemi):</b> Enflasyondan arındırılmış getiri:</p>
    ${f('(1 + nominal) = (1 + reel) × (1 + enflasyon) &nbsp;⇒&nbsp; reel = (1 + nominal) ÷ (1 + enflasyon) − 1 ≈ nominal − enflasyon')}
    <p><b>72 kuralı:</b> Paranın ikiye katlanma süresi ≈ 72 ÷ yıllık getiri (%). %8 getiriyle ≈ 9 yıl. Aynı kural enflasyona da uygulanır: %24 enflasyonda fiyatlar ≈ 3 yılda iki katına çıkar.</p></section>

  <section class="card doc" id="t-enf"><h2>7. Teori: Enflasyon nedir?</h2>
    <p><b>Tanım:</b> Enflasyon, mal ve hizmet fiyatlarının genel düzeyinin sürekli artmasıdır; tersinden bakıldığında paranın <b>alım gücünün düşmesidir</b>. Genellikle tüketici fiyat endeksindeki (TÜFE) yıllık yüzde değişimle ölçülür.</p>
    <h3>Nedenleri</h3>
    <ul>
      <li><b>Talep enflasyonu:</b> Harcamalar (kredi, kamu harcaması, para arzı) üretim kapasitesinden hızlı artar.</li>
      <li><b>Maliyet enflasyonu:</b> Enerji, hammadde, ücret veya kur artışı üretim maliyetlerini yükseltir.</li>
      <li><b>Beklenti enflasyonu:</b> Herkes fiyatların artacağını bekleyip fiyat ve ücretleri önceden yükseltir; kendi kendini besler.</li>
      <li><b>Kur geçişkenliği:</b> Yerel para değer kaybettiğinde ithal ürünler ve girdiler pahalanır.</li>
    </ul>
    <h3>Paranın değerine etkisi</h3>
    ${f('Bugünkü değer = Gelecekteki tutar ÷ (1 + enflasyon)<sup>yıl</sup>')}
    <p>%30 enflasyonda 1 yıl sonra alınacak 100 TL'nin bugünkü değeri 100 ÷ 1,30 ≈ 76,9 TL'dir. Yani <b>enflasyon borç alanın lehine, borç verenin ve nakit tutanın aleyhine</b> çalışır.</p></section>

  <section class="card doc" id="t-avantaj"><h2>8. Teori: Enflasyon nasıl avantaja dönüştürülür?</h2>
    <p>Temel ilke: Enflasyon, <b>nominal (tutarı sabit) borçların</b> reel yükünü azaltır, <b>nominal alacakların</b> ve nakdin değerini düşürür. Bu yüzden enflasyonlu ortamda kazananlar genellikle sabit faizle borçlanıp reel varlık tutanlardır.</p>
    <ul>
      <li><b>Sabit faizli, uzun vadeli, yerel para borcu:</b> Faiz oranı enflasyonun altındaysa (negatif reel faiz) borcun reel değeri her ay erir. Örneğin %25 sabit faizli bir kredi, %35 enflasyonda reel olarak yılda yaklaşık %7 küçülür. <i>Risk:</i> Enflasyon beklenenden hızlı düşerse yüksek sabit faiz ağır bir yüke dönüşür.</li>
      <li><b>Borçla reel varlık edinmek:</b> Gayrimenkul gibi değeri ve geliri (kira) enflasyonla birlikte artma eğiliminde olan varlıklar, sabit tutarlı borçla finanse edildiğinde enflasyondan iki yönlü fayda sağlar: borç reel olarak küçülürken varlık nominal olarak büyür.</li>
      <li><b>Off-plan / taksitli alım:</b> Sabit fiyatlı, uzun vadeli taksit planları enflasyon karşısında alıcı lehine çalışır; ileriki taksitlerin bugünkü değeri düşüktür (Enflasyon Hesabı modülüyle test edilebilir).</li>
      <li><b>Peşin ödeme yerine vadeli ödeme:</b> Vade farkı enflasyondan düşükse vadeli ödemek, peşin indirim enflasyondan yüksekse peşin ödemek avantajlıdır.</li>
      <li><b>Enflasyona endeksli araçlar:</b> TÜFE'ye endeksli tahviller, kira artış maddeleri, endeksli sözleşmeler alım gücünü korur.</li>
      <li><b>Nakit ve sabit getirili alacakları kısa tutmak:</b> Mevduat faizi enflasyonun altındaysa uzun vadeli nakit, alım gücü kaybettirir (Paranın Zaman Değeri modülündeki "reel getiri" bunu gösterir).</li>
      <li><b>Sert para / döviz:</b> Yüksek enflasyonlu ülkelerde birikimin bir kısmını düşük enflasyonlu para birimlerinde tutmak alım gücünü korumanın yaygın yoludur; ancak kur, faiz farkını bazen telafi eder bazen etmez.</li>
    </ul>
    <p class="muted small">Not: Enflasyon ücretli kesimin, sabit gelirlilerin ve tasarruf sahiplerinin aleyhine; borçluların ve reel varlık sahiplerinin lehine bir servet transferi yaratır.</p></section>

  <section class="card doc" id="t-devlet"><h2>9. Teori: Devletler borcu nasıl eritir / siler?</h2>
    <p>Kamu borcunu azaltmanın yolları, iktisat literatüründe (ör. Reinhart & Sbrancia, <i>The Liquidation of Government Debt</i>) genellikle şu başlıklarla incelenir. Bunların bir kısmı açık, bir kısmı örtük (gizli) borç silme yöntemidir.</p>
    <ol>
      <li><b>Ekonomik büyüme:</b> Borç/GSYH oranı, ekonomi borçtan hızlı büyüdüğünde düşer. En sağlıklı yoldur ama yavaştır.</li>
      <li><b>Bütçe fazlası (kemer sıkma):</b> Vergileri artırıp harcamaları kısarak borcun anaparası ödenir. Siyasi olarak zordur.</li>
      <li><b>Enflasyonla eritme:</b> Borç yerel para cinsinden ve sabit faizliyse, enflasyon borcun reel değerini düşürür. Devlet aynı nominal tutarı geri öder ama bu tutarın alım gücü azalmıştır. Bu bir tür "enflasyon vergisi"dir ve yükü tahvil sahipleri ile nakit tutanlar taşır.</li>
      <li><b>Finansal baskı (financial repression):</b> Faiz oranlarını enflasyonun altında tutarak (negatif reel faiz), bankaları ve emeklilik fonlarını devlet tahvili almaya yönlendirerek, sermaye kontrolleri koyarak borç sessizce eritilir. İkinci Dünya Savaşı sonrası ABD ve İngiltere, yüksek savaş borçlarını büyük ölçüde büyüme, ılımlı enflasyon ve negatif reel faiz birleşimiyle düşürmüştür.</li>
      <li><b>Parasallaştırma:</b> Merkez bankasının devlet tahvili satın alması (para basarak finansman). Kısa vadede borç yükünü hafifletir; aşırısı yüksek enflasyona yol açar.</li>
      <li><b>Devalüasyon:</b> Yerel para cinsinden borç, yabancı alacaklı açısından dövizle ölçüldüğünde küçülür. Ancak döviz cinsinden borçlarda tam tersine borç yükü büyür.</li>
      <li><b>Yeniden yapılandırma / temerrüt:</b> Vadeyi uzatma, faizi düşürme veya anaparayı kısmen silme (haircut). Örneğin 2012'de Yunanistan'ın özel alacaklılarla yaptığı yapılandırma. Açık bir borç silmedir; ülkenin itibarına ve borçlanma maliyetine zarar verir.</li>
      <li><b>Borç affı / uluslararası programlar:</b> Az gelişmiş ülkeler için çok taraflı kuruluşların borç azaltma programları.</li>
    </ol>
    <p><b>Bireysel yatırımcı için ders:</b> Yüksek borçlu devletlerin örtük olarak enflasyon ve negatif reel faiz tercih etme eğilimi vardır. Bu ortamda yerel para cinsinden sabit getirili alacaklar reel değer kaybeder; sabit faizli yerel para borcu ve reel varlıklar göreceli olarak kazanır.</p></section>

  <section class="card doc" id="t-arb"><h2>10. Teori: Faiz arbitrajı</h2>
    <p><b>Tanım:</b> Arbitraj, aynı varlığın farklı piyasalardaki fiyat farkından risksiz kâr elde etmektir. Faiz arbitrajında bu fark, iki ülkenin faiz oranları arasındadır: düşük faizli para biriminde borçlanılır, yüksek faizli para biriminde yatırım yapılır.</p>
    <h3>İşlem adımları</h3>
    <ol><li>A ülkesinde r<sub>A</sub> faizle borç al.</li><li>Parayı spot kur S ile B para birimine çevir.</li><li>B ülkesinde r<sub>B</sub> faizle yatır.</li><li>Vade sonunda B parasını tekrar A parasına çevir ve borcu öde.</li></ol>
    ${f('Kâr = [ Borç × S × (1 + r<sub>B</sub>)<sup>T</sup> ] ÷ S<sub>T</sub> − Borç × (1 + r<sub>A</sub>)<sup>T</sup>')}
    <p class="small">S: bugünkü kur (1 A = S birim B) · S<sub>T</sub>: vade sonundaki kur · T: yıl</p>
    <h3>Karşılıklı (covered) faiz paritesi – CIP</h3>
    <p>Yatırımcı vade sonundaki kur riskini bugünden <b>forward (vadeli) kur</b> F ile kapatırsa, piyasa dengesinde forward kur faiz farkını tam olarak yok edecek şekilde fiyatlanır:</p>
    ${f('F = S × (1 + r<sub>B</sub>)<sup>T</sup> ÷ (1 + r<sub>A</sub>)<sup>T</sup>')}
    <p>Bankanın forward kuru bu teorik değerden saparsa (işlem maliyetlerinden fazla), <b>risksiz arbitraj</b> fırsatı vardır. Gelişmiş piyasalarda bu fırsatlar çok küçüktür ve hızla kapanır.</p>
    <h3>Karşılıksız (uncovered) faiz paritesi – UIP ve carry trade</h3>
    <p>Kur riski kapatılmazsa işlem <b>carry trade</b> olur. Teoriye (UIP) göre yüksek faizli para birimi, faiz farkı kadar değer kaybetmelidir:</p>
    ${f('Beklenen yıllık değer kaybı ≈ r<sub>B</sub> − r<sub>A</sub> &nbsp;⇒&nbsp; Beklenen kâr ≈ (r<sub>B</sub> − r<sub>A</sub>) − kur değişimi')}
    <p>Uygulamada UIP çoğu zaman tutmaz (<i>forward primi bulmacası</i>): yüksek faizli para birimleri ortalamada faiz farkı kadar değer kaybetmeyebilir; bu da carry trade'i uzun dönemde kârlı kılabilir. Ancak kazançlar küçük ve düzenli, kayıplar ise ani ve büyük olur ("merdivenle çık, asansörle in"). Kriz dönemlerinde yüksek faizli para birimleri bir anda sert değer kaybedebilir.</p>
    <h3>Satın alma gücü paritesi (PPP) ile bağlantı</h3>
    ${f('Beklenen kur değişimi ≈ enflasyon<sub>B</sub> − enflasyon<sub>A</sub>')}
    <p>Uzun vadede kurlar, enflasyon farkını takip etme eğilimindedir. Platformdaki PPP senaryosu bu varsayımı kullanır.</p>
    <h3>Başabaş değer kaybı</h3>
    ${f('Başabaş kur S<sub>T</sub>* = S × (1 + r<sub>B</sub>)<sup>T</sup> ÷ (1 + r<sub>A</sub>)<sup>T</sup> &nbsp;(maliyetler hariç)')}
    <p>Vade sonundaki kur bu seviyenin altında kalırsa işlem kârlıdır. Dikkat: maliyetsiz başabaş kur, CIP forward kuruyla aynıdır.</p>
    <h3>Riskler</h3>
    <ul><li><b>Kur riski:</b> En büyük risk; tek bir devalüasyon yılların faiz farkını silebilir.</li><li><b>Faiz riski:</b> Değişken faizli borçta borçlanma maliyeti artabilir.</li><li><b>Likidite ve sermaye kontrolleri:</b> Parayı çıkarmak veya çevirmek kısıtlanabilir.</li><li><b>Vergi ve işlem maliyetleri:</b> Stopaj, kur makası ve havale masrafları getiriyi azaltır.</li><li><b>Karşı taraf / banka riski:</b> Mevduat sigortası limitleri ülkeden ülkeye değişir.</li></ul></section>

  <section class="card doc" id="k-sss"><h2>11. Sık sorulan sorular ve uyarılar</h2>
    <p><b>Banka faizleri neden otomatik güncellenmiyor?</b> Bankalar mevduat faizlerini herkese açık bir veri servisiyle yayınlamıyor. Bu yüzden her ülke için büyük bir bankanın oranı tarih ve kaynak linkiyle bir tabloda tutuluyor ve düzenli olarak güncelleniyor. Kendi bankanızın teklifini her zaman elle girebilirsiniz.</p>
    <p><b>Enflasyon neden geçen yılın değeri değil?</b> IMF'in bu yıl için yaptığı tahmin kullanılır; bu, aylık açıklanan son yıllık enflasyondan farklı olabilir. Güncel aylık veriyi elle girebilirsiniz.</p>
    <p><b>Kur tahmini ne kadar güvenilir?</b> Son 5 yılın ortalama kur değişimi geçmişe dayalı bir varsayımdır, tahmin değildir. Farklı senaryoları elle deneyin.</p>
    <p><b>Dolar bazında getiri neden temkinli?</b> Hesap, enflasyondan arındırılmış tutarı tahmini kurla dolara çevirir. Yüksek enflasyonlu ülkelerde kur kaybı da büyük ölçüde enflasyondan kaynaklandığı için bu yaklaşım muhafazakâr (kötümser) sonuç verir; nominal tutardan hesaplanan dolar değeri kartta ayrıca gösterilir.</p>
    <p class="verdict neg">⚠️ Bu platform bilgilendirme ve eğitim amaçlıdır; yatırım tavsiyesi değildir. Vergi oranları ve banka faizleri yaklaşık değerlerdir; işlem yapmadan önce bankanızla ve bir vergi danışmanıyla teyit edin.</p></section>`;

  FIN.register({
    id: 'kilavuz', icon: '📘', title: 'Kılavuz & Teori',
    render: () => `
      <header class="mod-head"><h1>📘 Kullanım Kılavuzu ve Teori</h1>
        <p>Platformun nasıl kullanılacağı ve hesapların arkasındaki finans teorisi. <button type="button" id="guidePrint">🖨 Yazdır / PDF</button></p></header>
      <div class="guide">
        <div class="card toc"><b>İçindekiler</b><ol>${TOC.map(([id, t]) => `<li><a href="#" data-go="${id}">${t}</a></li>`).join('')}</ol></div>
        <div>${BODY}</div>
      </div>`,
    mount: (root) => {
      root.addEventListener('click', (e) => {
        const a = e.target.closest('[data-go]');
        if (a) { e.preventDefault(); document.getElementById(a.dataset.go).scrollIntoView({ behavior: 'smooth' }); }
      });
      document.getElementById('guidePrint').onclick = () => window.print();
    }
  });
})();
