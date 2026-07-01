"""生成一个最小可用的示例 .3mf 文件(20mm 立方体),用于协议跳转 / 下载关联测试。
不依赖 OpenSCAD,纯手写 3MF (OPC zip) 结构,保证格式合法即可,不代表最终产线渲染质量。
"""
import zipfile
import os

OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "public", "sample.3mf")

CONTENT_TYPES = """<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>
"""

RELS = """<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>
"""

MODEL = """<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
 <resources>
  <object id="1" type="model">
   <mesh>
    <vertices>
     <vertex x="0" y="0" z="0"/>
     <vertex x="20" y="0" z="0"/>
     <vertex x="20" y="20" z="0"/>
     <vertex x="0" y="20" z="0"/>
     <vertex x="0" y="0" z="20"/>
     <vertex x="20" y="0" z="20"/>
     <vertex x="20" y="20" z="20"/>
     <vertex x="0" y="20" z="20"/>
    </vertices>
    <triangles>
     <triangle v1="0" v2="1" v3="2"/>
     <triangle v1="0" v2="2" v3="3"/>
     <triangle v1="4" v2="6" v3="5"/>
     <triangle v1="4" v2="7" v3="6"/>
     <triangle v1="0" v2="5" v3="1"/>
     <triangle v1="0" v2="4" v3="5"/>
     <triangle v1="1" v2="6" v3="2"/>
     <triangle v1="1" v2="5" v3="6"/>
     <triangle v1="2" v2="7" v3="3"/>
     <triangle v1="2" v2="6" v3="7"/>
     <triangle v1="3" v2="4" v3="0"/>
     <triangle v1="3" v2="7" v3="4"/>
    </triangles>
   </mesh>
  </object>
 </resources>
 <build>
  <item objectid="1"/>
 </build>
</model>
"""

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
with zipfile.ZipFile(OUT_PATH, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("[Content_Types].xml", CONTENT_TYPES)
    z.writestr("_rels/.rels", RELS)
    z.writestr("3D/3dmodel.model", MODEL)

print(f"written: {OUT_PATH}")
