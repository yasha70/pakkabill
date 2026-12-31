// Bank balance, Excel sheet or PakkaBill, side by side; and the three steps to start.
import { T } from './T';

const COLUMNS = [
  ['Bank balance', 'बैंक बैलेंस'],
  ['Excel sheet', 'Excel शीट'],
  ['PakkaBill', 'PakkaBill'],
];
// each cell: English, Hindi, and yes / part / no
const ROWS = [
  [['Profit after every fee', 'हर फ़ीस के बाद मुनाफ़ा'], ['A guess', 'अंदाज़ा', 'no'], ['If every formula is right', 'अगर हर फ़ॉर्मूला सही हो', 'part'], ['Worked out from your files', 'आपकी फ़ाइलों से निकला', 'yes']],
  [['Returns and RTO', 'रिटर्न और RTO'], ['Hidden', 'दिखते नहीं', 'no'], ['Typed in by hand', 'हाथ से भरने पड़ते हैं', 'part'], ['Shown apart, by product', 'अलग, हर प्रोडक्ट के हिसाब से', 'yes']],
  [['Matches the payment', 'पेमेंट से मिलान'], ['No way to tell', 'पता नहीं चलता', 'no'], ['Row by row, by you', 'आप खुद, एक-एक लाइन', 'part'], ['To the paisa', 'पैसे-पैसे तक', 'yes']],
  [['Best and worst products', 'सबसे अच्छे और खराब प्रोडक्ट'], ['No', 'नहीं', 'no'], ['With a pivot table', 'पिवट टेबल से', 'part'], ['Listed for you', 'सूची तैयार', 'yes']],
  [['GSTR-1 file', 'GSTR-1 फ़ाइल'], ['No', 'नहीं', 'no'], ['No', 'नहीं', 'no'], ['Checked, ready to upload', 'जाँची हुई, अपलोड के लिए तैयार', 'yes']],
  [['Your part', 'आपका काम'], ['Hope', 'उम्मीद', 'no'], ['All of it', 'सब कुछ', 'part'], ['Add the file', 'फ़ाइल डालना', 'yes']],
];
const SIGN = { yes: '✓', part: '~', no: '✕' };

export function Compare() {
  return (
    <section className="ph-sec" id="ph-why" aria-labelledby="ph-why-h">
      <div className="ph-wrap">
        <div className="ph-head ph-rv">
          <h2 id="ph-why-h">
            <T
              en={
                <>
                  Three ways to know your profit. <em>One that tells you.</em>
                </>
              }
              hi={
                <>
                  मुनाफ़ा जानने के तीन तरीके। <em>सही बताने वाला एक।</em>
                </>
              }
            />
          </h2>
        </div>
        <table className="vs ph-rv">
          <thead>
            <tr>
              <td />
              {COLUMNS.map(([en, hi]) => (
                <th key={en} scope="col">
                  <T en={en} hi={hi} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([[en, hi], ...cells]) => (
              <tr key={en}>
                <th scope="row">
                  <T en={en} hi={hi} />
                </th>
                {cells.map(([cellEn, cellHi, kind], i) => (
                  <td key={i}>
                    <small aria-hidden="true">
                      <T en={COLUMNS[i][0]} hi={COLUMNS[i][1]} />
                    </small>
                    <span className={`vs__cell is-${kind}`}>
                      <i aria-hidden="true">{SIGN[kind]}</i>
                      <T en={cellEn} hi={cellHi} />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const STEPS = [
  ['Download', 'डाउनलोड करें', 'Get the payment or settlement report from your platform. The app shows where each one is.', 'अपने प्लेटफ़ॉर्म से पेमेंट या सेटलमेंट रिपोर्ट लें। कौन सी कहाँ मिलेगी, ऐप बताता है।'],
  ['Upload', 'अपलोड करें', 'Add the file to Profit & Loss. Enter what each product costs you once; PakkaBill remembers it.', 'फ़ाइल को प्रॉफ़िट और लॉस में डालें। हर प्रोडक्ट की लागत एक बार डालें, PakkaBill याद रखता है।'],
  ['See and share', 'देखें और शेयर करें', 'See your profit and what to fix. Download an easy summary, or a full report for your CA.', 'मुनाफ़ा और क्या सुधारना है, देखें। आसान सारांश या CA के लिए पूरी रिपोर्ट डाउनलोड करें।'],
];

export function Steps() {
  return (
    <section className="ph-sec steps" id="ph-how" aria-labelledby="ph-how-h">
      <div className="ph-wrap">
        <div className="ph-head ph-rv">
          <h2 id="ph-how-h">
            <T en="Your real profit in 3 steps" hi="3 स्टेप में असली मुनाफ़ा" />
          </h2>
        </div>
        <ol className="ph-rv">
          {STEPS.map(([en, hi, textEn, textHi], i) => (
            <li key={en}>
              <b aria-hidden="true">{i + 1}</b>
              <h3>
                <T en={en} hi={hi} />
              </h3>
              <p>
                <T en={textEn} hi={textHi} />
              </p>
            </li>
          ))}
        </ol>
        <p className="steps__go">
          <a className="ph-btn ph-btn--lg" href="#/pnl">
            <T en="Open Profit & Loss" hi="प्रॉफ़िट और लॉस खोलें" />
          </a>
          <span className="ph-fine">
            <T en="No report yet? Look around with sample data first." hi="रिपोर्ट नहीं है? पहले सैंपल डेटा से देख लें।" />
          </span>
        </p>
      </div>
    </section>
  );
}
