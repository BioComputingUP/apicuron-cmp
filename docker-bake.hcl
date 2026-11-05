# Image builds for the CMP. `docker buildx bake server` builds the widget with
# consent-lib/Dockerfile (Node 16) and feeds it into server/Dockerfile.
#
#   docker buildx bake server                      # local image apicuron-cmp-server:local
#   TAG=1.2.0 docker buildx bake server --push     # what the release workflow does

variable "REGISTRY" { default = "ghcr.io/biocomputingup" }
variable "TAG" { default = "local" }
variable "GIT_SHA" { default = "unknown" }

group "default" { targets = ["server"] }

# Built widget package (widget.js + manifest.json); only used as a build context.
target "widget" {
  context    = "consent-lib"
  dockerfile = "Dockerfile"
  target     = "wc"
  args       = { GIT_SHA = GIT_SHA }
}

target "server" {
  context    = "server"
  dockerfile = "Dockerfile"
  target     = "prod"
  contexts   = { consent-lib = "target:widget" }
  platforms  = ["linux/amd64"]
  tags = TAG == "local" ? ["apicuron-cmp-server:local"] : [
    "${REGISTRY}/apicuron-cmp-server:${TAG}",
  ]
  labels = {
    "org.opencontainers.image.source"   = "https://github.com/BioComputingUP/apicuron-cmp"
    "org.opencontainers.image.revision" = GIT_SHA
    "org.opencontainers.image.licenses" = "GPL-3.0-or-later"
  }
}
