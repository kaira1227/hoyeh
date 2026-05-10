function applyCorrections(
  text: string,
  corrections: Array<[RegExp, string]>
) {
  return corrections.reduce(
    (current, [pattern, replacement]) =>
      current.replace(pattern, replacement),
    text
  )
}

const singlishCorrections: Array<[RegExp, string]> = [

  // =========================================================
  // WEATHER / SHIOK / SIA
  // =========================================================

  [/\bdo this better than she looks here\b/gi, "today's weather damn shiok sia"],
  [/\bdo this weather than she looks here\b/gi, "today's weather damn shiok sia"],
  [/\bdo this whether than she looks here\b/gi, "today's weather damn shiok sia"],
  [/\btoday weather damn shock sia\b/gi, "today weather damn shiok sia"],
  [/\btoday's weather damn shock sia\b/gi, "today's weather damn shiok sia"],
  [/\btoday weather damn she oak sia\b/gi, "today weather damn shiok sia"],
  [/\btoday's weather damn she oak sia\b/gi, "today's weather damn shiok sia"],
  [/\bweather damn shock\b/gi, 'weather damn shiok'],
  [/\bweather damn shook\b/gi, 'weather damn shiok'],
  [/\bweather damn she oak\b/gi, 'weather damn shiok'],

  // =========================================================
  // SHIOK
  // =========================================================

  [/\bshi oak\b/gi, 'shiok'],
  [/\bshe oak\b/gi, 'shiok'],
  [/\bdamn shock\b/gi, 'damn shiok'],
  [/\bvery shock\b/gi, 'very shiok'],
  [/\bso shock\b/gi, 'so shiok'],
  [/\bdamn shook\b/gi, 'damn shiok'],
  [/\bshiok ah\b/gi, 'shiok ah'],
  [/\bshiok lah\b/gi, 'shiok lah'],
  [/\bshiok sia\b/gi, 'shiok sia'],

  // =========================================================
  // SHAG / SIAN
  // =========================================================

  [/\bshake\b/gi, 'shag'],
  [/\bshaked\b/gi, 'shag'],
  [/\bshaking\b/gi, 'shag'],
  [/\bvery tired\b/gi, 'very shag'],
  [/\bso tired\b/gi, 'so shag'],
  [/\bi am tired\b/gi, 'I am shag'],
  [/\bi'm tired\b/gi, "I'm shag"],

  [/\bsee an\b/gi, 'sian'],
  [/\bsee and\b/gi, 'sian'],
  [/\bsee on\b/gi, 'sian'],
  [/\bcyan\b/gi, 'sian'],
  [/\bsiam\b/gi, 'sian'],
  [/\bvery boring\b/gi, 'very sian'],
  [/\bso boring\b/gi, 'so sian'],
  [/\bwah sian\b/gi, 'wah sian'],
  [/\bdamn sian\b/gi, 'damn sian'],

  // =========================================================
  // JIALAT / CHIALAT
  // =========================================================

  [/\bjia lat\b/gi, 'jialat'],
  [/\bji ah lat\b/gi, 'jialat'],
  [/\bgee ah lat\b/gi, 'jialat'],
  [/\bgia lat\b/gi, 'jialat'],
  [/\bjeer lat\b/gi, 'jialat'],
  [/\bchialat\b/gi, 'chialat'],
  [/\bchia lat\b/gi, 'chialat'],
  [/\bchee ah lat\b/gi, 'chialat'],
  [/\bcheer lat\b/gi, 'chialat'],
  [/\bwah jialat\b/gi, 'wah jialat'],
  [/\bdamn jialat\b/gi, 'damn jialat'],

  // =========================================================
  // KAYPOH / KIASU / KIASI
  // =========================================================

  [/\bkay poh\b/gi, 'kaypoh'],
  [/\bkaypo\b/gi, 'kaypoh'],
  [/\bkpo\b/gi, 'kaypoh'],
  [/\bkapo\b/gi, 'kaypoh'],
  [/\bcapo\b/gi, 'kaypoh'],

  [/\bkia su\b/gi, 'kiasu'],
  [/\bkey ah sue\b/gi, 'kiasu'],
  [/\bkey are sue\b/gi, 'kiasu'],

  [/\bkia si\b/gi, 'kiasi'],
  [/\bkey ah see\b/gi, 'kiasi'],

  // =========================================================
  // PARTICLES
  // =========================================================

  [/\bla\b/gi, 'lah'],
  [/\blar\b/gi, 'lah'],
  [/\bluh\b/gi, 'lah'],

  [/\ble\b/gi, 'leh'],
  [/\blay\b/gi, 'leh'],

  [/\blorh\b/gi, 'lor'],
  [/\blaw\b/gi, 'lor'],

  [/\bmehh\b/gi, 'meh'],

  [/\bsee ah\b/gi, 'sia'],
  [/\bseeya\b/gi, 'sia'],

  // =========================================================
  // AIYOH / AIYA / WAH
  // =========================================================

  [/\bayo\b/gi, 'aiyoh'],
  [/\baiyo\b/gi, 'aiyoh'],
  [/\bai yoh\b/gi, 'aiyoh'],
  [/\baya\b/gi, 'aiya'],
  [/\bai yah\b/gi, 'aiya'],
  [/\bwaa\b/gi, 'wah'],
  [/\bwahh\b/gi, 'wah'],

  // =========================================================
  // MAKAN / TAPAO
  // =========================================================

  [/\bmark on\b/gi, 'makan'],
  [/\bmah kan\b/gi, 'makan'],
  [/\bmakann\b/gi, 'makan'],

  [/\btar pow\b/gi, 'tapao'],
  [/\bta pow\b/gi, 'tapao'],

  [/\bda bao\b/gi, 'dabao'],

  // =========================================================
  // KOPI / TEH
  // =========================================================

  [/\bcopy o\b/gi, 'kopi o'],
  [/\bcoffee o\b/gi, 'kopi o'],

  [/\bcopy c\b/gi, 'kopi c'],
  [/\bcoffee c\b/gi, 'kopi c'],

  [/\btay see\b/gi, 'teh c'],
  [/\bthere see\b/gi, 'teh c'],

  [/\bkopi peng\b/gi, 'kopi peng'],
  [/\bteh peng\b/gi, 'teh peng'],

  // =========================================================
  // PAISEH / ALAMAK
  // =========================================================

  [/\bpaisay\b/gi, 'paiseh'],
  [/\bpai say\b/gi, 'paiseh'],
  [/\bpie say\b/gi, 'paiseh'],
  [/\bpice eh\b/gi, 'paiseh'],

  [/\balama\b/gi, 'alamak'],
  [/\ballamak\b/gi, 'alamak'],
  [/\ba la mak\b/gi, 'alamak'],

  // =========================================================
  // BO BIAN / SUAY / SWEE
  // =========================================================

  [/\bbo pian\b/gi, 'bo bian'],
  [/\bbo bian\b/gi, 'bo bian'],
  [/\bno choice lah\b/gi, 'bo bian lah'],

  [/\bsway\b/gi, 'suay'],
  [/\bsuay lah\b/gi, 'suay lah'],

  [/\bswee\b/gi, 'swee'],
  [/\bswee lah\b/gi, 'swee lah'],

  // =========================================================
  // BLUR / SOTONG
  // =========================================================

  [/\bso tong\b/gi, 'sotong'],
  [/\bsaw tong\b/gi, 'sotong'],
  [/\bblur sotong\b/gi, 'blur like sotong'],
  [/\bcatch no ball\b/gi, 'catch no ball'],

  // =========================================================
  // CHOPE
  // =========================================================

  [/\bchop seat\b/gi, 'chope seat'],
  [/\bchop table\b/gi, 'chope table'],
  [/\bchope table\b/gi, 'chope table'],
  [/\bchope seat\b/gi, 'chope seat'],

  // =========================================================
  // SG ELDER TERMS
  // =========================================================

  [/\banti\b/gi, 'auntie'],
  [/\baunty\b/gi, 'auntie'],
  [/\bankle\b/gi, 'uncle'],

  [/\bah ma\b/gi, 'ah ma'],
  [/\bah gong\b/gi, 'ah gong'],
  [/\bah boy\b/gi, 'ah boy'],
  [/\bah girl\b/gi, 'ah girl'],

  // =========================================================
  // SINGAPORE PLACES
  // =========================================================

  [/\btoa payoh\b/gi, 'Toa Payoh'],
  [/\bto payoh\b/gi, 'Toa Payoh'],
  [/\bang mo kio\b/gi, 'Ang Mo Kio'],
  [/\bamk\b/gi, 'AMK'],
  [/\btampines\b/gi, 'Tampines'],
  [/\byishun\b/gi, 'Yishun'],
  [/\bbedok\b/gi, 'Bedok'],
  [/\bjurong\b/gi, 'Jurong'],
  [/\bwoodlands\b/gi, 'Woodlands'],
  [/\bhougang\b/gi, 'Hougang'],
  [/\bserangoon\b/gi, 'Serangoon'],
  [/\bbukit batok\b/gi, 'Bukit Batok'],
  [/\bbukit merah\b/gi, 'Bukit Merah'],
  [/\bclementi\b/gi, 'Clementi'],
  [/\bsengkang\b/gi, 'Sengkang'],
  [/\bpunggol\b/gi, 'Punggol'],

  // =========================================================
  // SG TERMS
  // =========================================================

  [/\bpolly clinic\b/gi, 'polyclinic'],
  [/\bpoly clinic\b/gi, 'polyclinic'],

  [/\bcommunity centre\b/gi, 'community centre'],
  [/\bcommunity club\b/gi, 'community club'],

  [/\bcc\b/gi, 'community centre'],
  [/\bvoid deck\b/gi, 'void deck'],

  [/\bfair price\b/gi, 'FairPrice'],
  [/\bntf\b/gi, 'NTUC'],
  [/\bch as\b/gi, 'CHAS'],
  [/\bcpf\b/gi, 'CPF'],
  [/\bmedisave\b/gi, 'MediSave'],

  // =========================================================
  // EMOTIONS
  // =========================================================

  [/\bvery stress\b/gi, 'very stressed'],
  [/\bstressed out\b/gi, 'stress'],
  [/\bdepress\b/gi, 'depressed'],
  [/\bno mood\b/gi, 'no mood'],
  [/\blonely lah\b/gi, 'lonely lah'],

  // =========================================================
  // FILLER CLEANUP
  // =========================================================

  [/\blah lah\b/gi, 'lah'],
  [/\bleh leh\b/gi, 'leh'],
  [/\blor lor\b/gi, 'lor'],
  [/\bsia sia\b/gi, 'sia'],
]

export function fixEnglishSinglishTranscript(text: string) {
  return applyCorrections(text, singlishCorrections)
    .replace(/\s+/g, ' ')
    .trim()
}