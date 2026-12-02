# Builds for the CMP. `docker buildx bake server` builds the widget with
# consent-lib/Dockerfile (Node 16) and feeds it into server/Dockerfile.
#
#   docker buildx bake -f docker-bake.hcl lib                         # consent-lib/dist/out/{lib,wc,demo}
#   docker buildx bake -f docker-bake.hcl server                      # local image apicuron-cmp-server:local
#   TAG=1.2.0 LATEST=true docker buildx bake -f docker-bake.hcl server --push   # what the release workflow does

variable "REGISTRY" { default = "ghcr.io/biocomputingup" }
variable "TAG" { default = "local" }
variable "GIT_SHA" { default = "unknown" }
# Also tag :latest (stable releases only).
variable "LATEST" { default = false }

group "default" { targets = ["server"] }

# consent-lib/Dockerfile (Node 16) builds.
target "_consent-lib" {
  context    = "consent-lib"
  dockerfile = "Dockerfile"
  args       = { GIT_SHA = GIT_SHA }
}

# Library, widget and demo files: consent-lib/dist/out/{lib,wc,demo}.
target "lib" {
  inherits = ["_consent-lib"]
  target   = "out"
  output   = ["type=local,dest=consent-lib/dist/out"]
}

# Built widget package (widget.js + manifest.json); only used as a build context.
target "widget" {
  inherits = ["_consent-lib"]
  target   = "wc"
}

target "server" {
  context    = "server"
  dockerfile = "Dockerfile"
  target     = "prod"
  contexts   = { consent-lib = "target:widget" }
  platforms  = ["linux/amd64"]
  tags = TAG == "local" ? ["apicuron-cmp-server:local"] : concat(
    ["${REGISTRY}/apicuron-cmp-server:${TAG}"],
    LATEST ? ["${REGISTRY}/apicuron-cmp-server:latest"] : [],
  )
  labels = {
    "org.opencontainers.image.source"   = "https://github.com/BioComputingUP/apicuron-cmp"
    "org.opencontainers.image.revision" = GIT_SHA
    "org.opencontainers.image.licenses" = "GPL-3.0-or-later"
  }
}
