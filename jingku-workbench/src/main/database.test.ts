import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { AppDatabase } from './database'
import { emptyFiltersForTest, goalsForTest, productForTest } from './test-fixtures'

const tempDirs:string[]=[]
const openDbs:AppDatabase[]=[]
function makeDb(){const dir=mkdtempSync(join(tmpdir(),'jingku-test-'));tempDirs.push(dir);const db=new AppDatabase(join(dir,'test.sqlite'),false);openDbs.push(db);return{db,path:join(dir,'test.sqlite')}}
afterEach(()=>{while(openDbs.length)openDbs.pop()?.close();while(tempDirs.length){const dir=tempDirs.pop();if(dir)rmSync(dir,{recursive:true,force:true})}})

describe('AppDatabase integrated workflow',()=>{
  it('persists product, three SKUs, scheme snapshots and profit handoff',()=>{
    const{db,path}=makeDb()
    const product=db.saveProduct(productForTest())
    expect(product.skus).toHaveLength(3)
    expect(db.listProducts({search:'TEST-SKU-2'})).toHaveLength(1)

    const goals=goalsForTest(),filters=emptyFiltersForTest()
    const generated=db.generateSchemeItems({goals,filters,lockedItems:[]})
    expect(generated).toHaveLength(3)
    const locked={...generated[0],locked:true}
    const regenerated=db.generateSchemeItems({goals:{...goals,targetSkuCount:2},filters,lockedItems:[locked]})
    expect(regenerated[0]).toMatchObject({skuId:locked.skuId,locked:true})

    const scheme=db.saveScheme({goals,filters,status:'completed',description:'测试方案',riskSummary:'',items:generated})
    expect(scheme.items).toHaveLength(3)
    const originalCost=scheme.items[0].snapshotPurchaseCostCents
    const changed={...product,skus:product.skus.map((sku)=>({...sku,purchaseCostCents:sku.purchaseCostCents+500}))}
    db.saveProduct(changed)
    const historical=db.getScheme(scheme.id)
    expect(historical.items[0].snapshotPurchaseCostCents).toBe(originalCost)
    expect(historical.items[0].isDataChanged).toBe(true)

    const profit=db.createProfitFromScheme(scheme.id)
    expect(profit.items).toHaveLength(3)
    expect(profit.items[0].purchaseCostCents).toBe(originalCost)
    expect(profit.scenarios).toHaveLength(3)
    expect(Number.isInteger(profit.scenarios[1].result.netProfitCents)).toBe(true)
    db.close()

    const reopened=new AppDatabase(path,false)
    openDbs.push(reopened)
    expect(reopened.listProducts()).toHaveLength(1)
    expect(reopened.listSchemes()).toHaveLength(1)
    expect(reopened.listProfits()).toHaveLength(1)
    reopened.close()
  })

  it('blocks silent deletion when a scheme references a product',()=>{
    const{db}=makeDb();const product=db.saveProduct(productForTest()),goals=goalsForTest(),filters=emptyFiltersForTest();const items=db.generateSchemeItems({goals,filters,lockedItems:[]});db.saveScheme({goals,filters,status:'draft',description:'',riskSummary:'',items})
    expect(()=>db.removeProduct(product.id)).toThrow(/正在被 1 个方案使用/)
    db.close()
  })

  it('groups CSV rows into one product with multiple SKUs and reports duplicate codes',()=>{
    const{db}=makeDb(),mapping={'商品名称':'productName','内部货号':'internalSku','SKU':'skuCode','库存':'stockCurrent','采购成本':'purchaseCostYuan'}
    const result=db.importRows([
      {'商品名称':'同款多色眼镜','内部货号':'CSV-P1','SKU':'CSV-BLACK','库存':'12','采购成本':'19.90'},
      {'商品名称':'同款多色眼镜','内部货号':'CSV-P1','SKU':'CSV-TEA','库存':'8','采购成本':'20.50'},
      {'商品名称':'重复行','内部货号':'CSV-P2','SKU':'CSV-TEA','库存':'1','采购成本':'1'}
    ],mapping)
    expect(result).toMatchObject({successCount:2,failureCount:1})
    const products=db.listProducts({search:'同款多色'})
    expect(products).toHaveLength(1)
    expect(products[0].skus).toHaveLength(2)
    expect(products[0].skus[0].purchaseCostCents).toBe(1990)
    db.close()
  })
})
