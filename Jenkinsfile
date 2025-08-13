pipeline {
    agent any
    environment {
        NODE_VERSION = "${env.BUILD_ID}-${env.GIT_COMMIT}"   // Version for Node.js app
        DOCKER_REGISTRY = "docker.io"
        MANIFEST_REPO = "git@github.com:your-org/k8s-manifests.git"
        MANIFEST_DIR = "manifests"
        MANIFEST_FILE = "values.yaml"  // example for Helm
        ARGOCD_TOKEN = credentials('argocd-token')
        GITHUB_TOKEN = credentials('github-token')

        DOCKERHUB_CREDENTIALS = 'dockerhub-credentials'
        NODE_IMAGE = "eawangya/node-app"  
        NGINX_IMAGE = 'eawangya/nginx-web'         
    }
    stages {
        stage('Unit Test') {
            steps {
                echo 'Running Unit Test'
                sh 'echo "Pretend tests are running..."'
            }
        }

        stage('Build Docker Images') {
            steps {
                script {
                    sh "docker build -t ${NODE_IMAGE}:${NODE_VERSION} ./app"
                    sh "docker build -t ${NGINX_IMAGE }:latest ./web"
                }
            }
        }

        stage('Push Docker Images') {
            steps {
                script {
                    docker.withRegistry('https://index.docker.io/v1/', DOCKERHUB_CREDENTIALS) {
                        sh "docker push ${NODE_IMAGE}:${NODE_VERSION}"
                        sh "docker push ${NGINX_IMAGE }:latest"
                    }
                }
            }
        }

        stage('Clone or Pull GitHub Manifest Repo') {
            steps {
                script {
                    if (!fileExists(MANIFEST_DIR)) {
                        sh "git clone ${MANIFEST_REPO} ${MANIFEST_DIR}"
                    } else {
                        dir(MANIFEST_DIR) {
                            sh "git pull origin main"
                        }
                    }
                }
            }
        }

        stage('Update Kubernetes Manifest File') {
            steps {
                script {
                    dir(MANIFEST_DIR) {
                        sh "sed -i 's|image: eawangya/node-app:.*|image: ${NODE_IMAGE}:${NODE_VERSION}|' ${MANIFEST_FILE}"
                    }
                }
            }
        }

        stage('Commit and Push Changes') {
            steps {
                script {
                    dir(MANIFEST_DIR) {
                        sh """
                        git config user.email "ci-bot@example.com"
                        git config user.name "CI Bot"
                        git checkout -b update-node-image-${NODE_VERSION}
                        git add ${MANIFEST_FILE}
                        git commit -m "Update Node.js image to ${NODE_VERSION}"
                        git push origin update-node-image-${NODE_VERSION}
                        """
                    }
                }
            }
        }

        stage('Create Pull Request') {
            steps {
                script {
                    def prTitle = "Update Node.js image to ${NODE_VERSION}"
                    def prBody = "Automated PR to update Node.js image version"
                    sh """
                    curl -X POST \
                         -H "Accept: application/vnd.github+json" \
                         -H "Authorization: token ${GITHUB_TOKEN}" \
                         https://api.github.com/repos/your-org/k8s-manifests/pulls \
                         -d '{
                               "title": "${prTitle}",
                               "head": "update-node-image-${NODE_VERSION}",
                               "base": "main",
                               "body": "${prBody}"
                             }'
                    """
                }
            }
        }
    }
}
