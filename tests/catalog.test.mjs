import test from "node:test";
import assert from "node:assert/strict";
import {WARRIORS,WORLDS,worldAt} from "../src/catalog.mjs";
test("approved catalog has eleven worlds and eleven unique warriors",()=>{assert.equal(WARRIORS.length,11);assert.equal(WORLDS.length,11);assert.equal(new Set(WARRIORS.map(w=>w.id)).size,11);assert.equal(WARRIORS[1].name,"Amber Dune Sentinel");assert.equal(WARRIORS[10].name,"Thunder Apostle");});
test("world rewards match approved order without obsolete Jade Guardian",()=>{assert.equal(WORLDS[0].reward,null);for(let i=1;i<11;i++)assert.equal(WORLDS[i].reward,WARRIORS[i].id);assert.equal(worldAt(11).id,"endless");});
