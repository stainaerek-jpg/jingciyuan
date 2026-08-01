import type { ProductInput, SchemeFilters, SchemeGoals, SkuInput } from '../../shared/types'

export const money = (cents:number|null|undefined):string => cents===null||cents===undefined?'—':new Intl.NumberFormat('zh-CN',{style:'currency',currency:'CNY'}).format(cents/100)
export const yuan = (cents:number|null|undefined):string => cents===null||cents===undefined?'':(cents/100).toFixed(2)
export const cents = (value:string|number):number => Math.max(0,Math.round((Number(value)||0)*100))
export const dateTime = (value:string|null|undefined):string => value?new Date(value).toLocaleString('zh-CN'):'尚无记录'
export const tags = (value:string):string[] => value.split(/[,，、|]/).map((item)=>item.trim()).filter(Boolean)
export const tagText = (value:string[]):string => value.join('、')
export const errorText = (error:unknown):string => error instanceof Error?error.message:String(error)

export const emptySku = ():SkuInput => ({code:'',frameColor:'',lensColor:'',lensFunction:'',barcode:'',stockCurrent:0,safetyStock:5,stockInTransit:0,stockReserved:0,purchaseCostCents:0,packagingCostCents:0,domesticShippingCents:0,suggestedRetailPriceCents:0,suggestedWholesalePriceCents:0,minimumPriceCents:0,moq:1,restockDays:7,status:'active',imagePath:'',notes:''})
export const emptyProduct = ():ProductInput => ({name:'',shortName:'',category:'眼镜',status:'active',brand:'',supplierId:null,supplierSku:'',internalSku:'',glassesType:'光学镜框',frameType:'全框',frameShape:'',frameMaterial:'',lensMaterial:'树脂',lensFunction:'',styleTags:[],audienceTags:[],gender:'中性',ageGroup:'',faceShapeTags:[],sceneTags:[],description:'',notes:'',frameWidthMm:null,lensWidthMm:null,lensHeightMm:null,bridgeWidthMm:null,templeLengthMm:null,weightG:null,primaryImagePath:'',skus:[emptySku()]})
export const emptyGoals = ():SchemeGoals => ({name:'',type:'开学季方案',targetMarket:'国内市场',countryRegion:'中国',salesChannel:'电商',targetAudience:'学生',useScenario:'开学季',theme:'校园日常',budgetLimitCents:null,targetSkuCount:6,targetPurchaseQuantity:60,targetRetailMinCents:7900,targetRetailMaxCents:19900,targetWholesaleMinCents:null,targetWholesaleMaxCents:null,minMarginBps:3000,prioritizeInventory:false,excludeLowStock:true,onlyInStock:true,notes:''})
export const emptyFilters = ():SchemeFilters => ({glassesTypes:[],frameShapes:[],frameMaterials:[],frameColors:[],lensColors:[],lensFunctions:[],styles:[],audiences:[],scenes:[],supplierIds:[],minCostCents:null,maxCostCents:null,minRetailCents:null,maxRetailCents:null,minStock:null,maxRestockDays:null,productStatus:'active'})
