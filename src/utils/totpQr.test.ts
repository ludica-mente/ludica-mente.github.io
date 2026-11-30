import test from 'node:test';
import assert from 'node:assert/strict';
import {totpQrImage} from './totpQr';
const svg='<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#000"/></svg>';
const expected='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
test('accepts raw SVG, XML headers, DOCTYPE, data URL variants and percent encoding',()=>{
 for(const value of [svg,'<?xml version="1.0"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n'+svg,'data:image/svg+xml;utf-8,'+svg,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),'data:image/svg+xml;base64,'+btoa(svg),encodeURIComponent(svg)])assert.equal(totpQrImage(value),expected);
});
test('rejects non-image and remote URLs',()=>{
 for(const value of [undefined,'','https://example.invalid/qr','data:text/html,<svg>','<svg>','data:image/png;base64,AAAA'])assert.equal(totpQrImage(value),'');
});
