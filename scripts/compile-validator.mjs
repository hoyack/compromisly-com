import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import standalone from 'ajv/dist/standalone/index.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {receiptSchema} from '../src/schemas.mjs';
const ajv=new Ajv2020({strict:false,allErrors:true,code:{source:true,esm:false}});addFormats(ajv);
await mkdir('.generated',{recursive:true});
await writeFile('.generated/receipt-validator.cjs',standalone(ajv,ajv.compile(receiptSchema)));
