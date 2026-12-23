import test from 'node:test'
import assert from 'node:assert/strict'
import {choose} from '../walk/moon/index.js'

test('a small chip with a great name is not asked for the finest Moon',()=>{
  // As browsers give them, cut short. Until now each of them got four samples and the finest soil, like the great cards below.
  const small=['ANGLE (NVIDIA, NVIDIA GeForce MX150 (0x00001D10) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (NVIDIA, NVIDIA GeForce GT 710 (0x0000128B) Direct3D11)','NVIDIA GeForce GT 1030/PCIe/SSE2','GeForce 940MX','NVIDIA GeForce 840M','NVIDIA Quadro K620M',
    'ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11)','ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) (0x000064A0) Direct3D11)','AMD Radeon RX Vega 10 Graphics']
  const great=['ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Ti (0x00001C82) Direct3D11)','NVIDIA GeForce RTX 3060 Laptop GPU','NVIDIA GeForce GTX 860M','ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar','ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x000056A0) Direct3D11)',
    'ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11)','ANGLE (AMD, Radeon RX Vega 56 Direct3D11)','AMD Radeon Pro 5300M OpenGL Engine','ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11)','Apple M1','ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)']
  for(const card of small)assert.equal(choose({card}),'medium',card)
  for(const card of great)assert.equal(choose({card}),'high',card)
  // These had the middle one before, and a phone the plain one.
  for(const card of ['Apple GPU','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11)','ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11)',''])assert.equal(choose({card}),'medium',card)
  assert.equal(choose({card:'Apple GPU',coarse:true}),'low')
})
