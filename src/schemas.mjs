export const protocol='cmp.protocol.v0.1';
const str=(maxLength=256)=>({type:'string',maxLength});
export const uuid={type:'string',pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'};
export const timestamp={type:'string',format:'date-time',pattern:'^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$'};
export const hash={type:'string',pattern:'^sha256:[0-9a-f]{64}$'};
const party={enum:['A','B']};
export const mechanism={enum:['k_double_auction','nash_bargaining','single_text']};
export const object=(properties,required=Object.keys(properties),additionalProperties=true)=>({type:'object',properties,required,additionalProperties});
export const schema=(name,body)=>({$schema:'https://json-schema.org/draft/2020-12/schema',$id:`https://compromisly.com/schemas/${protocol}/${name}.schema.json`,'x-capabilityTier':'demo',...body});
const textResult=object({kind:{const:'text'},proposalHash:hash,proposalText:str(8192),votes:object({A:{enum:['accept','reject']},B:{enum:['accept','reject']}})});
const priceResult=object({kind:{const:'unit_price'},currency:{type:'string',pattern:'^[A-Z]{3}$'},scale:{type:'integer',minimum:0,maximum:8},price:{type:'string',pattern:'^[0-9]+(?:\\.[0-9]+)?$'},unit:str(),quantity:{type:'integer',minimum:1},buyerPartyId:party,sellerPartyId:party});
const packageResult=object({kind:{const:'package'},packageId:str(128),assignment:{type:'object',minProperties:1}});
export const receiptSchema=schema('receipt',object({
 protocol:{const:protocol},receiptId:uuid,receiptType:{enum:['settlement','no_deal']},tableId:uuid,mechanism,
 mechanismParams:{type:'object'},outcome:{enum:['settled','no_deal','expired','withdrawn','aborted']},
 reasonCode:{enum:['CMP_SETTLED','CMP_NO_OVERLAP','CMP_TEXT_REJECTED','CMP_EXPIRED_COMMIT_WINDOW','CMP_EXPIRED_REVEAL_WINDOW','CMP_WITHDRAWN','CMP_ABORTED_PROTOCOL']},
 commitments:object({A:{anyOf:[hash,{type:'null'}]},B:{anyOf:[hash,{type:'null'}]}}),
 result:{anyOf:[{type:'null'},priceResult,packageResult,textResult]},subject:str(200),openedAt:timestamp,deadline:timestamp,issuedAt:timestamp,
 settlementHooks:{type:'null'},privacy:object({reservationsIncluded:{const:false},utilitiesIncluded:{const:false},noncesIncluded:{const:false}}),
 limitations:{type:'array',minItems:1,maxItems:20,items:{type:'string',minLength:1,maxLength:4096}},
 capabilityTier:{const:'demo'},reputationEligible:{const:false},verificationMode:{const:'demo_signed'},
 verification:object({alg:{const:'ed25519-jcs-v1'},keyId:str(128),publicKey:object({kty:{const:'OKP'},crv:{const:'Ed25519'},x:{type:'string',pattern:'^[A-Za-z0-9_-]{43}$'}}),signature:{type:'string',pattern:'^ed25519:[A-Za-z0-9_-]{86}$'},signedOver:{const:'jcs(receipt minus verification)'},preview:{const:true},productionTrusted:{const:false}},['alg','keyId','publicKey','signature','preview','productionTrusted'])
}));
// Conditional result rules follow the CTO wire names, not the illustrative CPO names.
receiptSchema.allOf=[
 {if:{properties:{reasonCode:{const:"CMP_SETTLED"}}},then:{properties:{outcome:{const:"settled"}}}},
 {if:{properties:{outcome:{const:'settled'}}},then:{properties:{receiptType:{const:'settlement'},reasonCode:{const:'CMP_SETTLED'},commitments:object({A:hash,B:hash}),result:{type:'object'}}},else:{properties:{receiptType:{const:'no_deal'}}}},
 ...[['k_double_auction',priceResult,{k:{type:'string',pattern:'^(?:0(?:\\.[0-9]{1,8})?|1(?:\\.0{1,8})?)$'}}],['nash_bargaining',packageResult,{utilityScale:{type:'integer',minimum:1,maximum:1000000}}],['single_text',textResult,{proposalHash:hash}]].map(([m,result,params])=>({if:{properties:{mechanism:{const:m}}},then:{properties:{mechanismParams:object(params)},allOf:[{if:{properties:{outcome:{const:'settled'}}},then:{properties:{result}}}]}})),
 ...[['CMP_NO_OVERLAP','no_deal'],['CMP_EXPIRED_COMMIT_WINDOW','expired'],['CMP_EXPIRED_REVEAL_WINDOW','expired'],['CMP_WITHDRAWN','withdrawn'],['CMP_ABORTED_PROTOCOL','aborted']].map(([code,outcome])=>({if:{properties:{reasonCode:{const:code}}},then:{properties:{outcome:{const:outcome},result:{type:'null'}}}})),
 {if:{properties:{reasonCode:{const:'CMP_TEXT_REJECTED'}}},then:{properties:{outcome:{const:'no_deal'},mechanism:{const:'single_text'},result:textResult}}}
];
const decimal={type:'string',pattern:'^[0-9]+\\.[0-9]{2}$'};
const envelopeSchema=schema('envelope',{oneOf:[
 object({role:{enum:['buyer','seller']},issue:object({kind:{const:'unit_price'},unit:str(),currency:{type:'string',pattern:'^[A-Z]{3}$'},scale:{const:2}}),reservation:object({amount:decimal}),quantity:object({min:{type:'integer',minimum:1},max:{type:'integer',minimum:1}})},undefined,false),
 object({packages:{type:'array',minItems:1,items:object({id:str(128),assignment:{type:'object'},declaredUtility:{type:'integer',minimum:0,maximum:10000}})},disagreementUtility:{type:'integer',minimum:0,maximum:10000}},undefined,false),
 object({vote:{enum:['accept','reject']}},undefined,false)
]});
const commitSchema=schema('commit',object({protocol:{const:protocol},tableId:uuid,partyId:party,mechanism,commitAlg:{const:'sha256-jcs-v1'},commitment:hash,committedAt:timestamp,expiresAt:timestamp}));
const revealSchema=schema('reveal',object({protocol:{const:protocol},tableId:uuid,partyId:party,mechanism,mechanismParams:{type:'object'},envelope:{$ref:envelopeSchema.$id},blindingNonce:{type:'string',pattern:'^[0-9a-f]{64}$'}}));
const grantSchema=schema('grant',object({protocol:{const:protocol},grantId:uuid,principalId:str(128),delegateId:str(128),scopes:{type:'array',minItems:1,uniqueItems:true,items:{enum:['table:open','envelope:commit','envelope:reveal','table:close','receipt:read','receipt:verify']}},constraints:object({mechanisms:{type:'array',items:mechanism},maxNotional:object({currency:{const:'USD'},amount:decimal}),counterpartAllowlist:{type:'array',items:str(128)}}),notBefore:timestamp,expiresAt:timestamp}));
const errorSchema=schema('error',object({protocol:{const:protocol},error:object({reasonCode:{type:'string',pattern:'^CMP_[A-Z_]+$'},message:str(512),tableId:uuid,state:str(),requestId:uuid},['reasonCode','message'])}));
const openSchema=schema('open-table',object({protocol:{const:protocol},subject:str(200),counterpart:object({kind:{enum:['human_invite','agent']},principalId:str(128)},['kind']),deadline:timestamp,mechanism,mechanismParams:{type:'object'}},undefined,false));
export const schemas={receipt:receiptSchema,envelope:envelopeSchema,commit:commitSchema,reveal:revealSchema,error:errorSchema,grant:grantSchema,'open-table':openSchema};
