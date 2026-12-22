# JPEXS Free Flash Decompiler (headless CLI). All Flash tooling lives in this image.
FROM eclipse-temurin:21-jre-noble

ARG FFDEC_VERSION=26.6.0
ARG FFDEC_SHA256=91ca988d223ba111e0c73b70b2c4929e1d042083cae9c5be13bf605c5f5c2615

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl unzip ca-certificates fontconfig fonts-dejavu-core libfreetype6 libxrender1 libxtst6 libxi6 \
 && rm -rf /var/lib/apt/lists/* \
 && curl -fsSL -o /tmp/ffdec.zip "https://github.com/jindrapetrik/jpexs-decompiler/releases/download/version${FFDEC_VERSION}/ffdec_${FFDEC_VERSION}.zip" \
 && echo "${FFDEC_SHA256}  /tmp/ffdec.zip" | sha256sum -c - \
 && mkdir -p /opt/ffdec && unzip -q /tmp/ffdec.zip -d /opt/ffdec && rm /tmp/ffdec.zip

ENTRYPOINT ["java", "-Xmx10g", "-Djava.awt.headless=true", "-jar", "/opt/ffdec/ffdec.jar"]
