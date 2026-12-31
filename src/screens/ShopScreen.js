import { useEffect, useMemo, useState } from 'react';
import { SmartphoneIcon } from '../ui/icons';
import { DownloadIcon, ImagePlusIcon, UploadIcon, XIcon } from 'lucide-react';
import { BillPreview } from '../bills/BillSheet';
import { cleanPrefix, makeBillNumber } from '../bills/billNumber';
import { ACCENTS, PRO_DESIGNS } from '../bills/designs';
import { emptyBusiness, newBill, newItem, withTotals } from '../bills/model';
import { pdfCache } from '../bills/pdf';
import { ColumnChips, DesignPicker } from '../bills/pickers';
import { device, readImage, saveFile } from '../lib/files';
import { financialYear, today } from '../lib/format';
import { installListeners, installPrompt, promptInstall } from '../lib/install';
import { LOGO_DATA_URL } from '../lib/logo';
import { navigate } from '../lib/navigation';
import { checkGstin, cleanGstin } from '../lib/states';
import { IFSC_PATTERN, UPI_PATTERN } from '../lib/units';
import { useStore } from '../store/StoreProvider';
import { GstLookup } from '../ui/GstLookup';
import { confirmDialog } from '../ui/confirm';
import { Button, Field, IconButton, Input, Segmented, Select, StateOptions, Switch, Textarea } from '../ui/controls';
import { showToast } from '../ui/toast';

function ThemeSection() {
  let [state, setState] = useState(() => (window.pbTheme ? window.pbTheme.get() : 'auto'));
  useEffect(() => {
    let f = () => setState(window.pbTheme ? window.pbTheme.get() : 'auto');
    window.addEventListener('pbtheme', f);
    return () => window.removeEventListener('pbtheme', f);
  }, []);
  return (
    <section className="paper shop-sec pb-theme-sec" aria-labelledby="s-theme">
      <h2 id="s-theme" className="form-sec__title">
        App colours
      </h2>
      <p className="fine">
        Light is white and bright. Dark is easy on the eyes at night. Auto follows your phone or computer's dark mode
        setting.
      </p>
      <Segmented
        value={state}
        label="App colours"
        onChange={(x) => window.pbTheme && window.pbTheme.set(x)}
        options={[
          {
            value: 'auto',
            label: 'Auto',
          },
          {
            value: 'light',
            label: 'Light',
          },
          {
            value: 'dark',
            label: 'Dark',
          },
        ]}
      />
    </section>
  );
}
export function ShopScreen() {
  let store = useStore();
  let { data, storage } = store;
  let business = data.business;
  let [state, setState] = useState(!!installPrompt);
  useEffect(() => {
    var e;
    e = () => setState(true);
    installListeners.add(e);
    let A = () => installListeners.delete(e);
    return () => {
      A();
    };
  }, []);
  let s = (A) => {
    store.saveBusiness({
      ...business,
      ...A,
    });
    pdfCache.clear();
  };
  let i = checkGstin(business.gstin);
  let l = !business.upi || UPI_PATTERN.test(business.upi.trim());
  let o = !business.ifsc || business.ifsc.length < 11 || IFSC_PATTERN.test(business.ifsc);
  let c = useMemo(
    () =>
      withTotals(
        newBill(
          {
            ...data,
            invoices: [],
          },
          {
            number: makeBillNumber(business.prefix, financialYear(today()).short, 1),
            buyer: {
              name: 'Sample Boutique',
              gstin: '',
              stateCode: business.stateCode,
              address: 'Buyer address appears here',
              phone: '',
              email: '',
            },
            pos: business.stateCode,
            notes: business.terms,
            items: [
              newItem({
                name: 'Readymade blouse, cotton',
                hsn: '620630',
                qty: '12',
                rate: '450',
              }),
              newItem({
                name: 'Readymade blouse, silk',
                hsn: '620610',
                qty: '4',
                rate: '1850',
              }),
            ],
          },
        ),
      ),
    [data, business],
  );
  let u = device.standalone
    ? 'PakkaBill is installed on this device and opens without internet.'
    : device.file
      ? 'You are using the offline file. Keep it in a safe folder and open it in Chrome, Edge or Safari any time, no internet needed.'
      : device.pwa
        ? 'Install PakkaBill to open it from your home screen, even without internet.'
        : 'Save an offline copy: one file that opens in Chrome, Edge or Safari with no internet, on a laptop or an Android phone.';
  let f = async () => {
    let t = `PakkaBill-backup-${today()}.json`;
    try {
      let r = await saveFile(
        new Blob(
          [
            JSON.stringify({
              app: 'PakkaBill',
              version: 1,
              exportedAt: new Date().toISOString(),
              data: {
                business: data.business,
                parties: data.parties,
                products: data.products,
                invoices: data.invoices,
              },
            }),
          ],
          {
            type: 'application/json',
          },
        ),
        t,
      );
      if (r === 'saved') {
        store.markBackup();
        showToast(`Saved ${t}`);
      } else if (r === 'blocked') {
        showToast("This view can't save files.", {
          tone: 'error',
        });
      }
    } catch (e) {
      showToast(e.message, {
        tone: 'error',
      });
    }
  };
  let d = async (A) => {
    let t = A.target.files?.[0];
    A.target.value = '';
    if (t) {
      try {
        let A = (function (e) {
          let A;
          try {
            A = JSON.parse(e);
          } catch {
            throw Error("This file isn't a PakkaBill backup (not valid JSON).");
          }
          let t = A;
          if (!t || t.app !== 'PakkaBill' || !t.data) {
            throw Error("This file isn't a PakkaBill backup.");
          }
          let dataValue = t.data;
          if (
            !Array.isArray(dataValue.invoices) ||
            !Array.isArray(dataValue.parties) ||
            !Array.isArray(dataValue.products)
          ) {
            throw Error('The backup is missing bills, parties or items.');
          }
          return {
            business: {
              ...emptyBusiness(),
              ...(dataValue.business || {}),
            },
            parties: dataValue.parties,
            products: dataValue.products,
            invoices: dataValue.invoices.map((e) => withTotals(e)),
          };
        })(await t.text());
        if (
          await confirmDialog({
            title: 'Replace everything with this backup?',
            body: `The backup has ${A.invoices.length} bills, ${A.parties.length} parties and ${A.products.length} items. What is on this device now will be replaced.`,
            confirm: 'Restore backup',
            danger: true,
          })
        ) {
          store.replaceAll(A);
          pdfCache.clear();
          showToast('Backup restored');
        }
      } catch (e) {
        showToast(e.message, {
          tone: 'error',
        });
      }
    }
  };
  let h = async () => {
    let e;
    let A;
    e = document.getElementById('pb-app');
    A = document.getElementById('pb-css');
    let t =
      e && A && e.text
        ? [
            '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#fdf8f3">\n<title>PakkaBill</title>',
            `<link rel="icon" href="${LOGO_DATA_URL}">`,
            (document.getElementById('pb-theme') ? document.getElementById('pb-theme').outerHTML : '') +
              '<style id="pb-css">' +
              A.textContent +
              '</style>',
            '</head>\n<body>\n<div id="root"></div>',
            '<script type="module" id="pb-app">' + e.text + '</script>',
            '</body>\n</html>',
          ].join('\n')
        : null;
    if (!t) {
      showToast('The offline copy is only available in the finished app.', {
        tone: 'error',
      });
      return;
    }
    try {
      let e = await saveFile(
        new Blob([t], {
          type: 'text/html',
        }),
        'PakkaBill.html',
      );
      if (e === 'saved') {
        showToast('Saved PakkaBill.html. Open it in your browser any time.');
      } else if (e === 'blocked') {
        showToast("This view can't save files.", {
          tone: 'error',
        });
      }
    } catch (e) {
      showToast(e.message, {
        tone: 'error',
      });
    }
  };
  let p = async () => {
    if (
      await confirmDialog({
        title: 'Delete all data on this device?',
        body: 'Bills, parties, items and shop details will be erased from this browser. Download a backup first if you might need them.',
        confirm: 'Delete everything',
        danger: true,
      })
    ) {
      store.clearAll();
      pdfCache.clear();
      showToast('All data deleted');
      navigate('/');
    }
  };
  let g = (e, A, t) => (
    <div className="pb-field">
      <span className="pb-field__label">{A}</span>
      <div className="img-pick">
        <div className="img-pick__box">
          {business[e] ? <img src={business[e]} alt={A} /> : <ImagePlusIcon size={22} aria-hidden />}
        </div>
        <label className="pb-btn pb-btn--secondary pb-btn--sm file-btn">
          <span>{business[e] ? 'Change' : `Add ${A.toLowerCase()}`}</span>
          <input
            type="file"
            accept="image/*"
            onClick={(x) => {
              if (!!window.pbGate && !window.pbGate('logo')) {
                x.preventDefault();
              }
            }}
            onChange={async (A) => {
              let r = A.target.files?.[0];
              A.target.value = '';
              if (r) {
                try {
                  let A = await readImage(r, t);
                  s(
                    e === 'logo'
                      ? {
                          logo: A,
                        }
                      : {
                          signature: A,
                        },
                  );
                  showToast(e === 'logo' ? 'Logo added' : 'Signature added');
                } catch (e) {
                  showToast(e.message, {
                    tone: 'error',
                  });
                }
              }
            }}
          />
        </label>
        {business[e] && (
          <IconButton
            label={`Remove ${A.toLowerCase()}`}
            onClick={() =>
              s(
                e === 'logo'
                  ? {
                      logo: '',
                    }
                  : {
                      signature: '',
                    },
              )
            }
          >
            <XIcon size={18} />
          </IconButton>
        )}
      </div>
    </div>
  );
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Shop</h1>
          <p className="page-sub">Details that print on every bill. Changes save as you type.</p>
        </div>
      </div>
      <div className="shop">
        <div className="shop__forms">
          <section className="paper shop-sec" aria-labelledby="s-shop">
            <h2 id="s-shop" className="form-sec__title">
              Your shop
            </h2>
            <div className="grid-2">
              <Field label="Shop or business name" className="span-2">
                <Input
                  value={business.name}
                  onChange={(e) =>
                    s({
                      name: e.target.value,
                    })
                  }
                  autoCapitalize="words"
                />
              </Field>
              <Field
                label="GSTIN"
                hint={i.state === 'empty' ? 'Your 15-character GST number' : i.message}
                tone={i.state === 'valid' ? 'ok' : i.state === 'checksum' ? 'warn' : undefined}
              >
                <>
                  <Input
                    className="mono-ish"
                    value={business.gstin}
                    onChange={(e) => {
                      let A;
                      let t;
                      t = checkGstin((A = cleanGstin(e.target.value).slice(0, 15)));
                      s({
                        gstin: A,
                        ...(t.stateCode && (t.state === 'valid' || t.state === 'checksum')
                          ? {
                              stateCode: t.stateCode,
                            }
                          : {}),
                      });
                      return;
                    }}
                    autoCapitalize="characters"
                    spellCheck={false}
                  />
                  <GstLookup
                    gstin={business.gstin}
                    ok={i.state === 'valid'}
                    onFill={(d) =>
                      s({
                        ...(business.name.trim() || !d.name
                          ? {}
                          : {
                              name: d.name,
                            }),
                        ...(d.address
                          ? {
                              address: d.address,
                            }
                          : {}),
                        ...(d.stateCode
                          ? {
                              stateCode: d.stateCode,
                            }
                          : {}),
                      })
                    }
                  />
                </>
              </Field>
              <Field label="State" hint="Decides CGST + SGST or IGST on each bill">
                <Select
                  value={business.stateCode}
                  onChange={(e) =>
                    s({
                      stateCode: e.target.value,
                    })
                  }
                  disabled={i.state === 'valid'}
                >
                  <StateOptions placeholder="Select state" />
                </Select>
              </Field>
              <Field label="Phone">
                <Input
                  inputMode="tel"
                  value={business.phone}
                  onChange={(e) =>
                    s({
                      phone: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={business.email}
                  onChange={(e) =>
                    s({
                      email: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Address" className="span-2">
                <Textarea
                  value={business.address}
                  onChange={(e) =>
                    s({
                      address: e.target.value,
                    })
                  }
                  rows={3}
                />
              </Field>
            </div>
          </section>
          <section className="paper shop-sec" aria-labelledby="s-look">
            <h2 id="s-look" className="form-sec__title">
              Look of your bills
            </h2>
            <div className="grid-2">
              {g('logo', 'Logo', 480)}
              {g('signature', 'Signature', 420)}
              <div className="pb-field span-2">
                <span className="pb-field__label">Design</span>
                <DesignPicker
                  value={business.template}
                  onChange={(e) => {
                    if (!PRO_DESIGNS.includes(e) || !window.pbGate || window.pbGate('design')) {
                      s({
                        template: e,
                      });
                    }
                  }}
                />
              </div>
              <div className="pb-field span-2">
                <span className="pb-field__label">Columns on your bills</span>
                <ColumnChips
                  value={business.cols}
                  onChange={(e) =>
                    s({
                      cols: e,
                    })
                  }
                />
                <span className="pb-field__msg">
                  New bills start with these columns, and you can change them on each bill. Bills to GST-registered
                  buyers always show the HSN code.
                </span>
              </div>
              <div className="pb-field">
                <span className="pb-field__label">Accent colour</span>
                <div className="swatches" role="group" aria-label="Accent colour">
                  {ACCENTS.map((e) => (
                    <button
                      key={e.value}
                      type="button"
                      className="swatch"
                      style={{
                        background: e.value,
                      }}
                      aria-label={e.name}
                      aria-pressed={business.accent === e.value}
                      onClick={() =>
                        s({
                          accent: e.value,
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className="fine">
              A signature signed on white paper and photographed straight works best. New bills use these settings; an
              old bill keeps its design unless you change it there.
            </p>
          </section>
          <section className="paper shop-sec" aria-labelledby="s-pay">
            <h2 id="s-pay" className="form-sec__title">
              Payments
            </h2>
            <div className="grid-2">
              <Field
                label="UPI ID"
                error={!l && 'This does not look like a UPI ID (name@bank)'}
                hint="Prints a QR code for the exact bill amount"
              >
                <Input
                  value={business.upi}
                  onChange={(e) =>
                    s({
                      upi: e.target.value.trim(),
                    })
                  }
                  placeholder="yourshop@okhdfcbank"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </Field>
              <Switch
                checked={business.showQr}
                onChange={(e) =>
                  s({
                    showQr: e,
                  })
                }
                label="Show the UPI QR on new bills"
                hint="Hidden automatically once a bill is paid"
              />
              <Field label="Account name">
                <Input
                  value={business.accountName}
                  onChange={(e) =>
                    s({
                      accountName: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Account number">
                <Input
                  inputMode="numeric"
                  value={business.accountNo}
                  onChange={(e) =>
                    s({
                      accountNo: e.target.value,
                    })
                  }
                />
              </Field>
              <Field
                label="IFSC"
                error={!o && 'IFSC looks like SBIN0001234 (11 characters)'}
                hint="Type the IFSC and the bank and branch fill in"
              >
                <Input
                  className="mono-ish"
                  value={business.ifsc}
                  onChange={(e) => {
                    let v = e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 11);
                    s({
                      ifsc: v,
                    });
                    if (IFSC_PATTERN.test(v) && v !== business.ifsc && window.pbIfscFetch) {
                      window.pbIfscFetch(v).then(
                        (b) => {
                          if (b && b.bank) {
                            s({
                              ifsc: v,
                              bankName: [b.bank, b.branch].filter(Boolean).join(', '),
                            });
                          }
                        },
                        () => {},
                      );
                    }
                  }}
                />
              </Field>
              <Field label="Bank and branch">
                <Input
                  value={business.bankName}
                  onChange={(e) =>
                    s({
                      bankName: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
          </section>
          <section className="paper shop-sec" aria-labelledby="s-bill">
            <h2 id="s-bill" className="form-sec__title">
              Bill settings
            </h2>
            <div className="grid-2">
              <Field
                label="Bill number prefix"
                hint={`Next bill looks like ${makeBillNumber(business.prefix, financialYear(today()).short, 1)}`}
              >
                <Input
                  value={business.prefix}
                  onChange={(e) =>
                    s({
                      prefix: cleanPrefix(e.target.value),
                    })
                  }
                  maxLength={6}
                />
              </Field>
              <Field
                label="Estimate prefix"
                hint={`Estimates look like ${makeBillNumber(business.estPrefix, financialYear(today()).short, 1)}`}
              >
                <Input
                  value={business.estPrefix}
                  onChange={(e) =>
                    s({
                      estPrefix: cleanPrefix(e.target.value),
                    })
                  }
                  maxLength={6}
                />
              </Field>
              <Field label="Default terms and notes" className="span-2">
                <Textarea
                  value={business.terms}
                  onChange={(e) =>
                    s({
                      terms: e.target.value,
                    })
                  }
                  rows={3}
                />
              </Field>
            </div>
            <div className="switch-list">
              <Switch
                checked={business.inclusive}
                onChange={(e) =>
                  s({
                    inclusive: e,
                  })
                }
                label="My rates include GST"
                hint="New bills start with GST-inclusive rates. You can switch on each bill."
              />
              <Switch
                checked={business.roundOff}
                onChange={(e) =>
                  s({
                    roundOff: e,
                  })
                }
                label="Round totals to the nearest rupee"
              />
              <Switch
                checked={business.composition}
                onChange={(e) =>
                  s({
                    composition: e,
                  })
                }
                label="I'm under the composition scheme"
                hint="New bills become bills of supply with no GST charged."
              />
            </div>
            <p className="fine">
              Numbers restart at 0001 each financial year (April to March). To continue an existing series, type the
              number on your next bill and the ones after it follow on.
            </p>
          </section>
          <section className="paper shop-sec" aria-labelledby="s-off">
            <h2 id="s-off" className="form-sec__title">
              Offline and backup
            </h2>
            <p>
              {u}
              {' Each copy of PakkaBill keeps its own bills, so move them between devices with a backup.'}
            </p>
            <div className="btn-row">
              {state && (
                <Button
                  icon={<SmartphoneIcon size={18} />}
                  onClick={async () => {
                    if (await promptInstall()) {
                      showToast('Installed');
                    }
                    setState(!!installPrompt);
                  }}
                >
                  Install app
                </Button>
              )}
              {!device.standalone && !device.file && (
                <Button variant="secondary" icon={<DownloadIcon size={18} />} onClick={h}>
                  Save offline copy
                </Button>
              )}
            </div>
            {device.ios && device.pwa && !device.standalone && (
              <p className="fine">On iPhone or iPad, tap Share, then Add to Home Screen.</p>
            )}
            <dl className="kv">
              <dt>Saved in</dt>
              <dd>
                {storage === 'idb'
                  ? 'This browser (IndexedDB)'
                  : storage === 'local'
                    ? 'This browser (local storage)'
                    : 'Memory only, lost when the page closes'}
              </dd>
              <dt>Last backup</dt>
              <dd>
                {((e) => {
                  if (!e) {
                    return 'Never';
                  }
                  let A = Math.floor((Date.now() - new Date(e).getTime()) / 86400000);
                  if (A <= 0) {
                    return 'Today';
                  } else if (A === 1) {
                    return 'Yesterday';
                  } else {
                    return `${A} days ago`;
                  }
                })(data.meta.lastBackup)}
              </dd>
              <dt>On this device</dt>
              <dd>
                {data.invoices.length}
                {' bills, '}
                {data.parties.length}
                {' parties, '}
                {data.products.length}
                {' items'}
              </dd>
            </dl>
            <div className="btn-row">
              <Button variant="secondary" icon={<DownloadIcon size={18} />} onClick={f}>
                Download backup
              </Button>
              <label className="pb-btn pb-btn--secondary file-btn">
                <UploadIcon size={18} />
                <span>Restore from backup</span>
                <input type="file" accept=".json,application/json" onChange={d} />
              </label>
            </div>
            <Button variant="ghost" className="is-danger wipe" onClick={p}>
              Delete all data on this device
            </Button>
          </section>
          <ThemeSection />
        </div>
        <aside className="shop__preview" aria-label="Bill preview">
          <BillPreview inv={c} biz={business} copy="original" maxScale={0.6} />
          <p className="stack-caption">Preview with sample items</p>
        </aside>
      </div>
    </div>
  );
}
