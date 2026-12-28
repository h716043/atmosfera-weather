import type {
  ActivityScore,
  AirQualityResponse,
  AlertThresholds,
  ForecastResponse,
  Language,
  TempUnit,
  WeatherAlert,
} from '../types/weather'
import { t6 } from './i18n'
import { findCurrentHourIndex, formatDayName, formatTemp } from './units'
import { getMetarPhenomenon, getWmoLabel } from './wmo'

export function computeAlerts(
  forecast: ForecastResponse,
  airQuality: AirQualityResponse | null,
  thresholds: AlertThresholds,
  lang: Language,
): WeatherAlert[] {
  if (!thresholds.enabled) return []
  const alerts: WeatherAlert[] = []
  const c = forecast.current
  const idx = findCurrentHourIndex(forecast.hourly.time, c.time)
  const next24PrecipProb = Math.max(
    0,
    ...forecast.hourly.precipitation_probability.slice(idx, idx + 24).map((v) => v ?? 0),
  )
  const next24MaxWind = Math.max(
    0,
    ...forecast.hourly.wind_gusts_10m.slice(idx, idx + 24).map((v) => v ?? 0),
  )
  const next24UvMax = Math.max(
    0,
    ...forecast.hourly.uv_index.slice(idx, idx + 24).map((v) => v ?? 0),
  )
  const vis = forecast.hourly.visibility[idx] ?? 10000
  const aqi = airQuality?.current?.european_aqi ?? null

  if ([95, 96, 99].includes(c.weather_code)) {
    alerts.push({
      id: 'wmo-storm',
      severity: 'danger',
      category: t6(lang, { tr: 'Fırtına', en: 'Storm', de: 'Sturm', fr: 'Orage', es: 'Tormenta', ar: 'عاصفة' }),
      title: t6(lang, {
        tr: 'Aktif Gök Gürültülü Fırtına',
        en: 'Active Thunderstorm Alert',
        de: 'Aktive Gewitterwarnung',
        fr: 'Orage actif',
        es: 'Tormenta eléctrica activa',
        ar: 'تحذير عاصفة رعدية نشطة',
      }),
      description: t6(lang, {
        tr: 'Şimşek, ani rüzgâr hamleleri ve dolu riski bulunuyor. Açık alanlardan uzak durun.',
        en: 'Lightning, sudden wind gusts and potential hail risk. Stay indoors.',
        de: 'Blitz-, Böen- und Hagelgefahr. Innenräume aufsuchen.',
        fr: 'Risque de foudre, rafales et grêle. Restez à l’abri.',
        es: 'Riesgo de rayos, ráfagas y granizo. Permanece bajo techo.',
        ar: 'خطر البرق والهبات القوية والبرد. ابق في الداخل.',
      }),
      value: getWmoLabel(c.weather_code, lang),
    })
  } else if ([65, 67, 75, 82, 86].includes(c.weather_code)) {
    alerts.push({
      id: 'wmo-precip',
      severity: 'danger',
      category: t6(lang, { tr: 'Şiddetli Yağış', en: 'Severe Precip', de: 'Starkniederschlag', fr: 'Fortes précip.', es: 'Precipitación intensa', ar: 'هطول شديد' }),
      title: getWmoLabel(c.weather_code, lang),
      description: t6(lang, {
        tr: 'Ulaşımda aksama ve su baskını/buzlanma riskine karşı tedbirli olun.',
        en: 'Take precautions against travel disruption, flooding, or icy surfaces.',
        de: 'Vorsicht vor Verkehrsbehinderungen, Nässe oder Glätte.',
        fr: 'Prudence face aux perturbations routières ou au verglas.',
        es: 'Precaución por posibles interrupciones o hielo en vía.',
        ar: 'توخ الحذر من تعطل السير أو الانزلاق.',
      }),
    })
  }

  if (c.temperature_2m >= thresholds.highTempC) {
    alerts.push({
      id: 'high-temp',
      severity: 'warning',
      category: t6(lang, { tr: 'Sıcaklık', en: 'Heat', de: 'Hitze', fr: 'Chaleur', es: 'Calor', ar: 'حرارة' }),
      title: t6(lang, {
        tr: 'Yüksek Sıcaklık Uyarısı',
        en: 'High Temperature Warning',
        de: 'Hitzewarnung',
        fr: 'Alerte forte chaleur',
        es: 'Aviso de alta temperatura',
        ar: 'تحذير ارتفاع الحرارة',
      }),
      description: t6(lang, {
        tr: `Mevcut sıcaklık eşiğinizin (${thresholds.highTempC}°C) üzerinde. Bol sıvı tüketin.`,
        en: `Current temperature exceeds your ${thresholds.highTempC}°C threshold. Stay hydrated.`,
        de: `Temperatur über Ihrem Schwellenwert (${thresholds.highTempC}°C). Viel trinken.`,
        fr: `Température au-dessus de votre seuil (${thresholds.highTempC}°C). Hydratez-vous.`,
        es: `La temperatura supera tu umbral (${thresholds.highTempC}°C). Hidrátate bien.`,
        ar: `الحرارة تتجاوز الحد المحدد (${thresholds.highTempC}°C). أكثر من السوائل.`,
      }),
      value: `${Math.round(c.temperature_2m)}°C`,
    })
  }

  if (c.temperature_2m <= thresholds.lowTempC) {
    alerts.push({
      id: 'low-temp',
      severity: c.temperature_2m <= 0 ? 'danger' : 'warning',
      category: t6(lang, { tr: 'Don / Soğuk', en: 'Cold / Frost', de: 'Kälte / Frost', fr: 'Froid / Gel', es: 'Frío / Helada', ar: 'برد / صقيع' }),
      title:
        c.temperature_2m <= 0
          ? t6(lang, { tr: 'Don ve Buzlanma Riski', en: 'Frost & Freeze Warning', de: 'Frost- und Glättewarnung', fr: 'Risque de gel et verglas', es: 'Alerta de helada', ar: 'تحذير صقيع وتجمد' })
          : t6(lang, { tr: 'Düşük Sıcaklık Uyarısı', en: 'Low Temperature Warning', de: 'Kältewarnung', fr: 'Alerte basse température', es: 'Aviso de frío', ar: 'تحذير انخفاض الحرارة' }),
      description: t6(lang, {
        tr: `Sıcaklık ${thresholds.lowTempC}°C eşiğinin altında. Kalın ve katmanlı giyinin.`,
        en: `Temperature is below your ${thresholds.lowTempC}°C threshold. Dress in warm layers.`,
        de: `Unter ${thresholds.lowTempC}°C. Warm im Zwiebellook kleiden.`,
        fr: `Sous ${thresholds.lowTempC}°C. Habillez-vous chaudement.`,
        es: `Por debajo de ${thresholds.lowTempC}°C. Abrígate en capas.`,
        ar: `الحرارة دون الحد المحدد (${thresholds.lowTempC}°C). ارتد ملابس دافئة.`,
      }),
      value: `${Math.round(c.temperature_2m)}°C`,
    })
  }

  if (c.wind_gusts_10m >= thresholds.highWindKmh || next24MaxWind >= thresholds.highWindKmh + 10) {
    const peak = Math.round(Math.max(c.wind_gusts_10m, next24MaxWind))
    alerts.push({
      id: 'high-wind',
      severity: next24MaxWind >= 70 ? 'danger' : 'warning',
      category: t6(lang, { tr: 'Rüzgâr', en: 'Wind', de: 'Wind', fr: 'Vent', es: 'Viento', ar: 'رياح' }),
      title: t6(lang, {
        tr: 'Kuvvetli Rüzgâr Hamlesi',
        en: 'Strong Wind Gust Advisory',
        de: 'Warnung vor starken Böen',
        fr: 'Avis de fortes rafales',
        es: 'Aviso de fuertes ráfagas',
        ar: 'تنبيه هبات رياح قوية',
      }),
      description: t6(lang, {
        tr: `Önümüzdeki 24 saat içinde rüzgâr hamleleri ${peak} km/sa hıza ulaşabilir.`,
        en: `Wind gusts may reach ${peak} km/h over the next 24 hours.`,
        de: `In den nächsten 24 Std. sind Böen bis ${peak} km/h möglich.`,
        fr: `Des rafales jusqu’à ${peak} km/h sont attendues sous 24h.`,
        es: `Ráfagas de hasta ${peak} km/h previstas en 24h.`,
        ar: `قد تصل هبات الرياح إلى ${peak} كم/س خلال 24 ساعة.`,
      }),
      value: `${peak} km/h`,
    })
  }

  if (next24PrecipProb >= thresholds.rainProbPct) {
    const pp = Math.round(next24PrecipProb)
    alerts.push({
      id: 'rain-prob',
      severity: 'info',
      category: t6(lang, { tr: 'Yağış', en: 'Rain', de: 'Regen', fr: 'Pluie', es: 'Lluvia', ar: 'مطر' }),
      title: t6(lang, {
        tr: 'Yüksek Yağış Olasılığı',
        en: 'High Precipitation Chance',
        de: 'Hohe Regenwahrscheinlichkeit',
        fr: 'Forte probabilité de pluie',
        es: 'Alta probabilidad de lluvia',
        ar: 'احتمال مرتفع لهطول الأمطار',
      }),
      description: t6(lang, {
        tr: `Önümüzdeki 24 saatte %${pp} yağış ihtimali var. Şemsiye almayı unutmayın.`,
        en: `There is a ${pp}% chance of precipitation in the next 24h.`,
        de: `Regenwahrscheinlichkeit in den nächsten 24 Std.: ${pp}%. Regenschirm mitnehmen.`,
        fr: `Probabilité de pluie de ${pp}% dans les 24h. Pensez au parapluie.`,
        es: `Hay un ${pp}% de probabilidad de lluvia en las próximas 24h.`,
        ar: `هناك احتمال ${pp}% لهطول الأمطار خلال الـ 24 ساعة القادمة.`,
      }),
      value: `%${pp}`,
    })
  }

  if (next24UvMax >= thresholds.highUv) {
    alerts.push({
      id: 'high-uv',
      severity: next24UvMax >= 8 ? 'warning' : 'info',
      category: 'UV',
      title: t6(lang, {
        tr: 'Yüksek UV İndeksi Bekleniyor',
        en: 'High UV Index Expected',
        de: 'Hoher UV-Index erwartet',
        fr: 'Indice UV élevé attendu',
        es: 'Índice UV alto previsto',
        ar: 'توقع مؤشر أشعة UV مرتفع',
      }),
      description: t6(lang, {
        tr: `Günün zirve UV değeri ${next24UvMax.toFixed(1)}. Güneş kremi ve gözlük kullanın.`,
        en: `Peak UV today reaches ${next24UvMax.toFixed(1)}. Use sunscreen and sunglasses.`,
        de: `UV-Höchstwert heute: ${next24UvMax.toFixed(1)}. Sonnenschutz nutzen.`,
        fr: `UV max aujourd’hui : ${next24UvMax.toFixed(1)}. Utilisez de la crème solaire.`,
        es: `UV máximo hoy: ${next24UvMax.toFixed(1)}. Usa protector solar.`,
        ar: `يصل مؤشر UV اليوم إلى ${next24UvMax.toFixed(1)}. استخدم واقياً للشمس.`,
      }),
      value: next24UvMax.toFixed(1),
    })
  }

  if (aqi != null && aqi >= thresholds.highAqi) {
    const aqiRound = Math.round(aqi)
    alerts.push({
      id: 'high-aqi',
      severity: aqi >= 80 ? 'danger' : 'warning',
      category: 'AQI',
      title: t6(lang, {
        tr: 'Hava Kalitesi Düşük',
        en: 'Poor Air Quality Alert',
        de: 'Schlechte Luftqualität',
        fr: 'Qualité de l’air dégradée',
        es: 'Alerta de calidad del aire',
        ar: 'انخفاض جودة الهواء',
      }),
      description: t6(lang, {
        tr: `Avrupa AQI ${aqiRound} seviyesinde. Hassas bireyler açık hava eforunu azaltmalı.`,
        en: `European AQI is ${aqiRound}. Sensitive individuals should reduce outdoor exertion.`,
        de: `EU-AQI liegt bei ${aqiRound}. Empfindliche Gruppen sollten Belastung meiden.`,
        fr: `IQA européen à ${aqiRound}. Limitez les efforts en extérieur.`,
        es: `ICA europeo en ${aqiRound}. Reduce esfuerzo físico al aire libre.`,
        ar: `مؤشر جودة الهواء الأوروبي ${aqiRound}. قلل المجهود الخارجي.`,
      }),
      value: `AQI ${aqiRound}`,
    })
  }

  if (vis < 2500) {
    const visKm = (vis / 1000).toFixed(1)
    alerts.push({
      id: 'low-vis',
      severity: vis < 1000 ? 'danger' : 'warning',
      category: t6(lang, { tr: 'Görüş', en: 'Visibility', de: 'Sichtweite', fr: 'Visibilité', es: 'Visibilidad', ar: 'الرؤية' }),
      title: t6(lang, {
        tr: 'Düşük Görüş Mesafesi',
        en: 'Low Visibility Advisory',
        de: 'Geringe Sichtweite',
        fr: 'Visibilité réduite',
        es: 'Baja visibilidad',
        ar: 'تدني مدى الرؤية',
      }),
      description: t6(lang, {
        tr: `Görüş mesafesi ${visKm} km. Sürüş sırasında dikkatli olun.`,
        en: `Visibility is down to ${visKm} km. Drive with caution.`,
        de: `Sichtweite nur ${visKm} km. Vorsichtig fahren.`,
        fr: `Visibilité limitée à ${visKm} km. Prudence au volant.`,
        es: `Visibilidad reducida a ${visKm} km. Conduce con precaución.`,
        ar: `مدى الرؤية ${visKm} كم فقط. قُد بحذر.`,
      }),
      value: `${visKm} km`,
    })
  }

  return alerts
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)))
}

function scoreColor(score: number): string {
  if (score >= 75) return '#10b981'
  if (score >= 55) return '#84cc16'
  if (score >= 35) return '#f59e0b'
  return '#ef4444'
}

export function computeActivityScores(
  forecast: ForecastResponse,
  airQuality: AirQualityResponse | null,
  lang: Language,
): ActivityScore[] {
  const c = forecast.current
  const idx = findCurrentHourIndex(forecast.hourly.time, c.time)
  const precipProb = forecast.hourly.precipitation_probability[idx] ?? 0
  const uv = forecast.hourly.uv_index[idx] ?? 0
  const aqi = airQuality?.current?.european_aqi ?? 25
  const pressurePrev = forecast.hourly.pressure_msl[Math.max(0, idx - 6)] ?? c.pressure_msl
  const pressureDelta = Math.abs(c.pressure_msl - pressurePrev)
  const temp = c.temperature_2m
  const wind = c.wind_speed_10m
  const hum = c.relative_humidity_2m

  const runScore = clamp(
    100 -
      Math.abs(temp - 15) * 2.5 -
      Math.max(0, wind - 18) * 1.6 -
      precipProb * 0.7 -
      Math.max(0, aqi - 35) * 0.8 -
      Math.max(0, uv - 6) * 5,
  )

  const cycleScore = clamp(
    100 -
      Math.abs(temp - 18) * 2.2 -
      Math.max(0, wind - 12) * 2.4 -
      precipProb * 0.85 -
      Math.max(0, aqi - 40) * 0.6,
  )

  const carWashScore = clamp(
    100 -
      Math.max(
        precipProb,
        ...forecast.hourly.precipitation_probability.slice(idx, idx + 48).map((v) => v ?? 0),
      ) *
        0.95 -
      Math.max(0, wind - 28) * 0.8,
  )

  const laundryScore = clamp(
    100 - precipProb * 0.9 - Math.max(0, hum - 40) * 0.9 + Math.min(18, wind * 0.7) + Math.min(12, Math.max(0, temp - 12)),
  )

  const photoScore = clamp(
    65 +
      (c.cloud_cover >= 20 && c.cloud_cover <= 65 ? 25 : c.cloud_cover < 20 ? 15 : -10) -
      (c.precipitation > 0.5 ? 35 : 0) +
      ((forecast.hourly.visibility[idx] ?? 10000) > 12000 ? 10 : -15),
  )

  const migraineComfort = clamp(100 - pressureDelta * 12 - Math.max(0, aqi - 45) * 0.6 - (hum > 82 ? 12 : 0))

  const level = (s: number) =>
    s >= 75
      ? t6(lang, { tr: 'Harika', en: 'Great', de: 'Super', fr: 'Idéal', es: 'Genial', ar: 'ممتاز' })
      : s >= 55
        ? t6(lang, { tr: 'Uygun', en: 'Good', de: 'Gut', fr: 'Bon', es: 'Bueno', ar: 'جيد' })
        : s >= 35
          ? t6(lang, { tr: 'Orta', en: 'Fair', de: 'Mäßig', fr: 'Moyen', es: 'Regular', ar: 'متوسط' })
          : t6(lang, { tr: 'Zorlu', en: 'Poor', de: 'Ungünstig', fr: 'Difficile', es: 'Malo', ar: 'صعب' })

  return [
    {
      id: 'running',
      label: t6(lang, { tr: 'Koşu & Spor', en: 'Running & Fitness', de: 'Laufen & Sport', fr: 'Course & Sport', es: 'Correr y Deporte', ar: 'الجري والرياضة' }),
      score: runScore,
      level: level(runScore),
      tip:
        runScore >= 70
          ? t6(lang, { tr: 'Açık hava antrenmanı için harika koşullar.', en: 'Ideal conditions for an outdoor run.', de: 'Ideale Bedingungen für Training im Freien.', fr: 'Conditions idéales pour courir.', es: 'Condiciones ideales para salir a correr.', ar: 'ظروف مثالية للتمارين الخارجية.' })
          : t6(lang, { tr: 'Kapalı salon veya akşam saatlerini değerlendirin.', en: 'Consider indoor workout or cooler hours.', de: 'Lieber drinnen trainieren.', fr: 'Préférez une séance en intérieur.', es: 'Considera entrenar bajo techo.', ar: 'يفضل التمرين في صالة مغلقة.' }),
      color: scoreColor(runScore),
    },
    {
      id: 'cycling',
      label: t6(lang, { tr: 'Bisiklet', en: 'Cycling', de: 'Radfahren', fr: 'Cyclisme', es: 'Ciclismo', ar: 'ركوب الدراجة' }),
      score: cycleScore,
      level: level(cycleScore),
      tip:
        wind > 28
          ? t6(lang, { tr: 'Yüksek rüzgâr direnci ve yan esintilere dikkat.', en: 'Mind strong headwinds and crosswind gusts.', de: 'Starken Gegen- und Seitenwind beachten.', fr: 'Attention aux rafales latérales.', es: 'Cuidado con viento en contra y lateral.', ar: 'انتبه للرياح المعاكسة والجانبية.' })
          : t6(lang, { tr: 'Rota planlamak için dengeli rüzgâr ve görüş.', en: 'Balanced wind and visibility for a ride.', de: 'Ausgewogener Wind für eine Tour.', fr: 'Bon équilibre vent/visibilité.', es: 'Viento y visibilidad equilibrados.', ar: 'رياح ورؤية متوازنة للرحلة.' }),
      color: scoreColor(cycleScore),
    },
    {
      id: 'carwash',
      label: t6(lang, { tr: 'Araç Yıkama', en: 'Car Wash', de: 'Autowäsche', fr: 'Lavage auto', es: 'Lavar coche', ar: 'غسيل السيارة' }),
      score: carWashScore,
      level: level(carWashScore),
      tip:
        carWashScore >= 65
          ? t6(lang, { tr: 'Önümüzdeki 48 saat yağış riski düşük.', en: 'Low rain risk over the next 48 hours.', de: 'Geringes Regenrisiko in 48 Std.', fr: 'Faible risque de pluie sous 48h.', es: 'Bajo riesgo de lluvia en 48h.', ar: 'احتمال أمطار منخفض خلال 48 ساعة.' })
          : t6(lang, { tr: 'Yaklaşan yağış nedeniyle ertelemek mantıklı.', en: 'Hold off — rain is likely within 48 hours.', de: 'Besser warten — Regen wahrscheinlich.', fr: 'Mieux vaut attendre la pluie.', es: 'Mejor espera, hay lluvia próxima.', ar: 'الأفضل التأجيل بسبب الأمطار القادمة.' }),
      color: scoreColor(carWashScore),
    },
    {
      id: 'laundry',
      label: t6(lang, { tr: 'Çamaşır Kurutma', en: 'Outdoor Drying', de: 'Wäschetrocknen', fr: 'Séchage linge', es: 'Secar ropa', ar: 'تجفيف الملابس' }),
      score: laundryScore,
      level: level(laundryScore),
      tip:
        laundryScore >= 65
          ? t6(lang, { tr: 'Düşük nem ve esinti hızlı kurutma sağlar.', en: 'Good airflow and dryness for fast drying.', de: 'Gute Luftzirkulation zum Trocknen.', fr: 'Bonne aération pour sécher vite.', es: 'Buen aire para secado rápido.', ar: 'تهوية جيدة للتجفيف السريع.' })
          : t6(lang, { tr: 'Yüksek nem veya yağış kurutmayı zorlaştırır.', en: 'Humidity or rain may slow outdoor drying.', de: 'Hohe Feuchte bremst das Trocknen.', fr: 'Humidité ou pluie défavorables.', es: 'Humedad o lluvia retrasan el secado.', ar: 'الرطوبة أو المطر يبطئان التجفيف.' }),
      color: scoreColor(laundryScore),
    },
    {
      id: 'photo',
      label: t6(lang, { tr: 'Fotoğrafçılık', en: 'Photography', de: 'Fotografie', fr: 'Photographie', es: 'Fotografía', ar: 'التصوير' }),
      score: photoScore,
      level: level(photoScore),
      tip:
        c.cloud_cover >= 20 && c.cloud_cover <= 65
          ? t6(lang, { tr: 'Parçalı bulutlar dramatik altın saat ışığı sunar.', en: 'Scattered clouds offer dramatic golden hour light.', de: 'Aufgelockerte Wolken für tolles Licht.', fr: 'Nuages parfaits pour l’heure dorée.', es: 'Nubes ideales para luz dorada.', ar: 'سحب مثالية لإضاءة الساعة الذهبية.' })
          : t6(lang, { tr: 'Gün batımı ve mavi saat ışığını takip edin.', en: 'Check blue and golden hour windows.', de: 'Blaue und goldene Stunde nutzen.', fr: 'Suivez les heures bleue et dorée.', es: 'Revisa hora azul y dorada.', ar: 'تابع الساعة الزرقاء والذهبية.' }),
      color: scoreColor(photoScore),
    },
    {
      id: 'migraine',
      label: t6(lang, { tr: 'Basınç Konforu', en: 'Pressure Comfort', de: 'Druckkomfort', fr: 'Confort baro.', es: 'Confort presión', ar: 'راحة الضغط' }),
      score: migraineComfort,
      level: level(migraineComfort),
      tip:
        pressureDelta > 4
          ? t6(lang, { tr: `Son 6 saatte basınç değişimi ${pressureDelta.toFixed(1)} hPa.`, en: `6h pressure swing of ${pressureDelta.toFixed(1)} hPa.`, de: `Druckänderung 6h: ${pressureDelta.toFixed(1)} hPa.`, fr: `Variation 6h : ${pressureDelta.toFixed(1)} hPa.`, es: `Cambio en 6h: ${pressureDelta.toFixed(1)} hPa.`, ar: `تغير الضغط خلال 6 ساعات: ${pressureDelta.toFixed(1)} hPa.` })
          : t6(lang, { tr: 'Atmosfer basıncı oldukça stabil seyrediyor.', en: 'Barometric pressure is steady and comfortable.', de: 'Luftdruck verläuft stabil.', fr: 'Pression atmosphérique stable.', es: 'Presión atmosférica estable.', ar: 'الضغط الجوي مستقر ومريح.' }),
      color: scoreColor(migraineComfort),
    },
  ]
}

export function getClothingAdvice(tempC: number, windKmh: number, precipProb: number, uv: number, lang: Language): {
  summary: string
  items: string[]
} {
  const feelsCold = tempC - Math.min(8, windKmh * 0.12)
  const items: string[] = []
  let summary = ''

  if (feelsCold < 2) {
    summary = t6(lang, { tr: 'Dondurucu soğuk: Çok katmanlı kışlık koruma gerekli.', en: 'Freezing cold: Full insulated winter layering advised.', de: 'Eiskalt: Warme Winterkleidung nötig.', fr: 'Glacial : multicouches d’hiver conseillé.', es: 'Helado: abrigo invernal en capas.', ar: 'برد قارس: يُنصح بملابس شتوية ثقيلة.' })
    items.push(
      t6(lang, { tr: 'Kalın Kaban / Kaz Tüyü', en: 'Insulated Coat', de: 'Wintermantel', fr: 'Manteau chaud', es: 'Abrigo térmico', ar: 'معطف ثقيل' }),
      t6(lang, { tr: 'Termal İçlik', en: 'Thermal Layer', de: 'Thermoschicht', fr: 'Couche thermique', es: 'Capa térmica', ar: 'طبقة حرارية' }),
      t6(lang, { tr: 'Bere & Eldiven', en: 'Beanie & Gloves', de: 'Mütze & Handschuhe', fr: 'Bonnet & Gants', es: 'Gorro y guantes', ar: 'قبعة وقفازات' }),
    )
  } else if (feelsCold < 10) {
    summary = t6(lang, { tr: 'Serin / soğuk hava: Mont ve sıcak tutan ara katman önerilir.', en: 'Cold weather: Jacket with a warm mid-layer recommended.', de: 'Kalt: Jacke mit warmem Pullover.', fr: 'Froid : veste et pull chaud.', es: 'Frío: chaqueta y jersey cálido.', ar: 'بارد: سترة وطبقة دافئة.' })
    items.push(
      t6(lang, { tr: 'Kışlık Mont', en: 'Heavy Jacket', de: 'Warme Jacke', fr: 'Veste chaude', es: 'Chaqueta gruesa', ar: 'سترة شتوية' }),
      t6(lang, { tr: 'Kazak / Polar', en: 'Sweater / Fleece', de: 'Pullover / Fleece', fr: 'Pull / Polaire', es: 'Jersey / Polar', ar: 'كنزة صوفية' }),
      t6(lang, { tr: 'Atkı', en: 'Scarf', de: 'Schal', fr: 'Écharpe', es: 'Bufanda', ar: 'وشاح' }),
    )
  } else if (feelsCold < 18) {
    summary = t6(lang, { tr: 'Ilık-serin geçiş havası: Hafif ceket idealdir.', en: 'Crisp mild weather: A light jacket works well.', de: 'Frisch & mild: Leichte Jacke ideal.', fr: 'Doux et frais : veste légère.', es: 'Fresco suave: chaqueta ligera.', ar: 'معتدل مائل للبرودة: سترة خفيفة.' })
    items.push(
      t6(lang, { tr: 'Trençkot / Hafif Ceket', en: 'Light Jacket', de: 'Leichte Jacke', fr: 'Veste légère', es: 'Chaqueta ligera', ar: 'جاكيت خفيف' }),
      t6(lang, { tr: 'Uzun Kollu', en: 'Long Sleeve', de: 'Langarmshirt', fr: 'Manches longues', es: 'Manga larga', ar: 'أكمام طويلة' }),
    )
  } else if (feelsCold < 25) {
    summary = t6(lang, { tr: 'Keyifli ve konforlu sıcaklık: Nefes alan giysiler seçin.', en: 'Comfortable warmth: Breathable everyday attire.', de: 'Angenehm warm: Luftige Kleidung.', fr: 'Agréable : vêtements respirants.', es: 'Agradable: ropa transpirable.', ar: 'دافئ مريح: ملابس قطنية مريحة.' })
    items.push(
      t6(lang, { tr: 'Tişört / Gömlek', en: 'T-Shirt / Shirt', de: 'T-Shirt / Hemd', fr: 'T-shirt / Chemise', es: 'Camiseta / Camisa', ar: 'قميص خفيف' }),
      t6(lang, { tr: 'İnce Hırka (Akşam)', en: 'Light Cardigan', de: 'Leichte Strickjacke', fr: 'Gilet léger', es: 'Rebeca ligera', ar: 'سترة رقيقة للمساء' }),
    )
  } else {
    summary = t6(lang, { tr: 'Sıcak hava: Açık renkli, pamuklu/keten ince kıyafetler giyin.', en: 'Warm / Hot: Light-colored, breathable linen or cotton.', de: 'Warm/Heiß: Helle, luftige Kleidung.', fr: 'Chaud : vêtements légers clairs.', es: 'Caluroso: ropa clara y fresca.', ar: 'حار: ملابس فاتحة وخفيفة.' })
    items.push(
      t6(lang, { tr: 'Keten / Pamuklu Üst', en: 'Breathable Top', de: 'Leinen/Baumwolle', fr: 'Haut léger', es: 'Prenda ligera', ar: 'ملابس كتان/قطن' }),
      t6(lang, { tr: 'Şapka', en: 'Sun Hat', de: 'Sonnenhut', fr: 'Chapeau', es: 'Gorra / Sombrero', ar: 'قبعة شمس' }),
    )
  }

  if (precipProb >= 40) items.push(t6(lang, { tr: 'Şemsiye / Yağmurluk', en: 'Umbrella / Rain Shell', de: 'Regenschirm', fr: 'Parapluie', es: 'Paraguas', ar: 'مظلة مطر' }))
  if (uv >= 5) items.push(t6(lang, { tr: 'Güneş Gözlüğü & SPF', en: 'Sunglasses & SPF', de: 'Sonnenbrille & LSF', fr: 'Lunettes & SPF', es: 'Gafas y SPF', ar: 'نظارات شمس وواقي' }))
  return { summary, items }
}

/** Generate concise deterministic Daily Weather Briefing */
export function generateDailyBriefing(
  cityName: string,
  forecast: ForecastResponse,
  airQuality: AirQualityResponse | null,
  lang: Language,
  tempUnit: TempUnit,
): string {
  const c = forecast.current
  const d = forecast.daily
  const maxT = formatTemp(d.temperature_2m_max[0], tempUnit)
  const minT = formatTemp(d.temperature_2m_min[0], tempUnit)
  const prob0 = d.precipitation_probability_max[0] ?? 0
  const aqi = airQuality?.current?.european_aqi ?? null
  const wx = getWmoLabel(c.weather_code, lang)

  if (lang === 'tr') {
    const rainPart = prob0 >= 50 ? `Bugün %${prob0} yağış ihtimali var, yanınıza şemsiye alın.` : 'Bugün belirgin yağış beklenmiyor.'
    const aqiPart = aqi != null && aqi >= 60 ? ` Hava kalitesi hassas seviyede (AQI ${Math.round(aqi)}).` : ''
    return `${cityName} şu anda ${formatTemp(c.temperature_2m, tempUnit)} ve ${wx.toLowerCase()}. Gün içinde ${minT}–${maxT} aralığı bekleniyor. ${rainPart}${aqiPart}`
  }
  if (lang === 'de') {
    return `${cityName}: ${formatTemp(c.temperature_2m, tempUnit)}, ${wx}. Heute ${minT}–${maxT}. Regenrisiko: ${prob0}%.`
  }
  if (lang === 'fr') {
    return `${cityName} : ${formatTemp(c.temperature_2m, tempUnit)}, ${wx}. Prévision ${minT}–${maxT}, pluie ${prob0}%.`
  }
  if (lang === 'es') {
    return `${cityName}: ${formatTemp(c.temperature_2m, tempUnit)}, ${wx}. Hoy ${minT}–${maxT}, lluvia ${prob0}%.`
  }
  if (lang === 'ar') {
    return `${cityName}: ${formatTemp(c.temperature_2m, tempUnit)}، ${wx}. المتوقع اليوم ${minT}–${maxT} مع احتمال أمطار ${prob0}%.`
  }
  const rainPart = prob0 >= 50 ? `Rain chance reaches ${prob0}% today — grab an umbrella.` : 'No major rain expected today.'
  const aqiPart = aqi != null && aqi >= 60 ? ` Air quality is elevated (AQI ${Math.round(aqi)}).` : ''
  return `${cityName} is currently ${formatTemp(c.temperature_2m, tempUnit)} with ${wx.toLowerCase()}. Expect ${minT}–${maxT} today. ${rainPart}${aqiPart}`
}

/** Deterministic Natural-Language Weather Q&A Engine (zero API keys needed) */
export function answerWeatherQuestion(
  question: string,
  forecast: ForecastResponse,
  airQuality: AirQualityResponse | null,
  lang: Language,
  tempUnit: TempUnit,
): string {
  const q = question.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-US')
  const d = forecast.daily
  const c = forecast.current

  // Tomorrow / umbrella / rain
  if (/(yarın|yarin|tomorrow|morgen|demain|mañana|غدا)/.test(q) || /(yağmur|yagmur|şemsiye|semsiye|rain|umbrella|regen|pluie|lluvia|مطر)/.test(q)) {
    const dayIdx = /(yarın|yarin|tomorrow|morgen|demain|mañana|غدا)/.test(q) ? 1 : 0
    const p = d.precipitation_probability_max[dayIdx] ?? 0
    const sum = (d.precipitation_sum[dayIdx] ?? 0).toFixed(1)
    const dayLbl = formatDayName(d.time[dayIdx], lang, dayIdx)
    const advice = p >= 45
      ? t6(lang, { tr: 'Evet, şemsiye almanız iyi olur.', en: 'Yes, bring an umbrella.', de: 'Ja, Schirm mitnehmen.', fr: 'Oui, prenez un parapluie.', es: 'Sí, lleva paraguas.', ar: 'نعم، خذ مظلة.' })
      : t6(lang, { tr: 'Şemsiye büyük olasılıkla gerekmeyecek.', en: 'You likely won’t need an umbrella.', de: 'Wahrscheinlich kein Schirm nötig.', fr: 'Probablement pas nécessaire.', es: 'Probablemente no haga falta.', ar: 'على الأرجح لن تحتاج مظلة.' })
    return `${dayLbl}: %${p} (${sum} mm). ${advice}`
  }

  // Weekend / picnic
  if (/(hafta sonu|piknik|weekend|picnic|wochenende|fin de semana|عطلة)/.test(q)) {
    const wkIndices = d.time
      .map((dt, i) => ({ i, dow: new Date(`${dt}T12:00:00`).getDay() }))
      .filter((x) => x.dow === 0 || x.dow === 6)
      .slice(0, 2)
    if (wkIndices.length > 0) {
      return wkIndices
        .map(({ i }) => `${formatDayName(d.time[i], lang, i)}: ${getWmoLabel(d.weather_code[i], lang)}, ${formatTemp(d.temperature_2m_min[i], tempUnit)}–${formatTemp(d.temperature_2m_max[i], tempUnit)}, %${d.precipitation_probability_max[i] ?? 0}`)
        .join(' · ')
    }
  }

  // Car wash best day
  if (/(yıkama|yikama|araç|araba|car|wash|auto|coche|سيارة)/.test(q)) {
    let bestIdx = 0
    let bestScore = Infinity
    for (let i = 0; i < Math.min(7, d.time.length); i++) {
      const score = (d.precipitation_probability_max[i] ?? 0) + (d.precipitation_probability_max[Math.min(d.time.length - 1, i + 1)] ?? 0) * 0.6
      if (score < bestScore) {
        bestScore = score
        bestIdx = i
      }
    }
    return t6(lang, {
      tr: `Araç yıkama için en uygun gün: ${formatDayName(d.time[bestIdx], lang, bestIdx)} (yağış ihtimali %${d.precipitation_probability_max[bestIdx] ?? 0}).`,
      en: `Best car wash day: ${formatDayName(d.time[bestIdx], lang, bestIdx)} (${d.precipitation_probability_max[bestIdx] ?? 0}% rain risk).`,
      de: `Bester Tag für Autowäsche: ${formatDayName(d.time[bestIdx], lang, bestIdx)} (${d.precipitation_probability_max[bestIdx] ?? 0}% Regen).`,
      fr: `Meilleur jour lavage auto : ${formatDayName(d.time[bestIdx], lang, bestIdx)} (${d.precipitation_probability_max[bestIdx] ?? 0}% pluie).`,
      es: `Mejor día para lavar el coche: ${formatDayName(d.time[bestIdx], lang, bestIdx)} (${d.precipitation_probability_max[bestIdx] ?? 0}% lluvia).`,
      ar: `أفضل يوم لغسيل السيارة: ${formatDayName(d.time[bestIdx], lang, bestIdx)} (احتمال المطر ${d.precipitation_probability_max[bestIdx] ?? 0}%).`,
    })
  }

  // Windiest day
  if (/(rüzgâr|ruzgar|wind|fırtına|storm|vent|viento|رياح)/.test(q)) {
    let maxIdx = 0
    let maxW = -1
    for (let i = 0; i < d.time.length; i++) {
      const w = d.wind_gusts_10m_max[i] ?? 0
      if (w > maxW) {
        maxW = w
        maxIdx = i
      }
    }
    return `${formatDayName(d.time[maxIdx], lang, maxIdx)} (${Math.round(maxW)} km/h)`
  }

  // Warmest / coldest
  if (/(sıcak|sicak|en yüksek|warm|hot|heiß|chaud|calor|أحر)/.test(q)) {
    let maxIdx = 0
    let maxT = -999
    for (let i = 0; i < d.time.length; i++) {
      const t = d.temperature_2m_max[i] ?? -999
      if (t > maxT) {
        maxT = t
        maxIdx = i
      }
    }
    return `${formatDayName(d.time[maxIdx], lang, maxIdx)}: ${formatTemp(maxT, tempUnit)} (${getWmoLabel(d.weather_code[maxIdx], lang)})`
  }

  if (/(soğuk|soguk|don|kar|cold|freeze|snow|kalt|froid|frío|برد|ثلج)/.test(q)) {
    let minIdx = 0
    let minT = 999
    for (let i = 0; i < d.time.length; i++) {
      const t = d.temperature_2m_min[i] ?? 999
      if (t < minT) {
        minT = t
        minIdx = i
      }
    }
    return `${formatDayName(d.time[minIdx], lang, minIdx)}: ${formatTemp(minT, tempUnit)} (${getWmoLabel(d.weather_code[minIdx], lang)})`
  }

  // Air quality
  if (/(hava kalitesi|aqi|polen|nefes|air|luft|aire|هواء)/.test(q)) {
    const aqi = airQuality?.current?.european_aqi ?? null
    const pm25 = airQuality?.current?.pm2_5 ?? null
    return `EU AQI: ${aqi != null ? Math.round(aqi) : '--'} · PM2.5: ${pm25 != null ? pm25.toFixed(1) : '--'} µg/m³`
  }

  // Default: current briefing
  return `${getWmoLabel(c.weather_code, lang)} · ${formatTemp(c.temperature_2m, tempUnit)} (${formatTemp(d.temperature_2m_min[0], tempUnit)}–${formatTemp(d.temperature_2m_max[0], tempUnit)}) · %${d.precipitation_probability_max[0] ?? 0}`
}

export function estimateCloudBaseMeters(tempC: number, dewPointC: number): number {
  return Math.max(120, Math.round((tempC - dewPointC) * 125))
}

export function computeGdd(tMax: number, tMin: number, base = 10): number {
  return Math.max(0, (tMax + tMin) / 2 - base)
}

export function generateMetarString(
  forecast: ForecastResponse,
  cityName: string,
): string {
  const c = forecast.current
  const idx = findCurrentHourIndex(forecast.hourly.time, c.time)
  const dew = Math.round(forecast.hourly.dew_point_2m[idx] ?? c.temperature_2m - 4)
  const vis = Math.min(9999, Math.round(forecast.hourly.visibility[idx] ?? 9999))
  const day = c.time.slice(8, 10)
  const hhmm = c.time.slice(11, 16).replace(':', '')
  const trAscii = cityName
    .replace(/[İı]/g, 'I')
    .replace(/[Şş]/g, 'S')
    .replace(/[Ğğ]/g, 'G')
    .replace(/[Üü]/g, 'U')
    .replace(/[Öö]/g, 'O')
    .replace(/[Çç]/g, 'C')
  const code = trAscii.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'X').padEnd(4, 'X')
  const windKt = Math.round(c.wind_speed_10m * 0.539957)
  const gustKt = Math.round(c.wind_gusts_10m * 0.539957)
  const windDir = String(Math.round(c.wind_direction_10m / 10) * 10 || 360).padStart(3, '0')
  const windPart =
    gustKt > windKt + 4
      ? `${windDir}${String(windKt).padStart(2, '0')}G${String(gustKt).padStart(2, '0')}KT`
      : `${windDir}${String(windKt).padStart(2, '0')}KT`
  const wx = getMetarPhenomenon(c.weather_code)
  const tempStr = `${c.temperature_2m < 0 ? 'M' : ''}${String(Math.abs(Math.round(c.temperature_2m))).padStart(2, '0')}`
  const dewStr = `${dew < 0 ? 'M' : ''}${String(Math.abs(dew)).padStart(2, '0')}`
  const qnh = `Q${String(Math.round(c.pressure_msl)).padStart(4, '0')}`
  return `METAR ${code} ${day}${hhmm}L ${windPart} ${String(vis).padStart(4, '0')} ${wx} ${tempStr}/${dewStr} ${qnh} AUTO`
}
